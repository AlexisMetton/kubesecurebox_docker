import os
import subprocess
import json
import uuid
import redis
from fastapi import FastAPI, HTTPException
from pydantic import BaseModel
from typing import Optional
import threading
import time

app = FastAPI(title="Nikto Service", version="1.0.0")

# Configuration Redis
redis_client = redis.Redis(host=os.getenv('REDIS_HOST', 'redis'), port=6379, decode_responses=True)

class NiktoRequest(BaseModel):
    target: str
    port: Optional[int] = 80
    ssl: Optional[bool] = False
    plugins: Optional[str] = None
    user_agent: Optional[str] = None
    cookies: Optional[str] = None
    auth: Optional[str] = None
    timeout: Optional[int] = 10
    output_format: Optional[str] = "txt"  # txt, csv, xml, json

class NiktoResponse(BaseModel):
    task_id: str
    status: str
    message: str

def run_nikto_task(task_id: str, target: str, port: int = 80, ssl: bool = False,
                   plugins: str = None, user_agent: str = None, cookies: str = None,
                   auth: str = None, timeout: int = 10, output_format: str = "txt"):
    """Exécute Nikto en arrière-plan"""
    try:
        output_file = f"/app/results/{task_id}_output.{output_format}"
        
        # Extraction du nom d'hôte de l'URL si nécessaire
        import urllib.parse
        if target.startswith(('http://', 'https://')):
            parsed_url = urllib.parse.urlparse(target)
            hostname = parsed_url.netloc
            # Si le port est dans l'URL, on l'utilise
            if ':' in hostname:
                hostname, url_port = hostname.split(':', 1)
                if port == 80:  # Si aucun port spécifié, utiliser celui de l'URL
                    port = int(url_port)
        else:
            hostname = target
        
        # Construction de la commande Nikto
        cmd = ["nikto", "-h", hostname]
        
        # Ajout du port
        if port != 80:
            cmd.extend(["-p", str(port)])
        
        # Créer le répertoire de résultats s'il n'existe pas
        os.makedirs("/app/results", exist_ok=True)
        
        # Ajout du SSL
        if ssl:
            cmd.extend(["-ssl"])
        
        # Ajout des plugins
        if plugins:
            cmd.extend(["-Plugins", plugins])
        
        # Ajout de l'user agent
        if user_agent:
            cmd.extend(["-useragent", user_agent])
        
        # Ajout des cookies
        if cookies:
            cmd.extend(["-C", cookies])
        
        # Ajout de l'authentification
        if auth:
            cmd.extend(["-id", auth])
        
        # Ajout du timeout
        if timeout:
            cmd.extend(["-timeout", str(timeout)])
        
        # Ajout du format de sortie
        if output_format == "csv":
            cmd.extend(["-Format", "csv"])
        elif output_format == "xml":
            cmd.extend(["-Format", "xml"])
        elif output_format == "json":
            cmd.extend(["-Format", "json"])
        
        # Ajout du fichier de sortie
        cmd.extend(["-output", output_file])
        
        # Log de la commande pour déboguer
        print(f"Exécution de la commande: {' '.join(cmd)}")
        
        # Exécution de Nikto
        result = subprocess.run(cmd, capture_output=True, text=True, timeout=900)
        
        # Log des résultats pour déboguer
        print(f"Code de retour: {result.returncode}")
        print(f"STDOUT: {result.stdout}")
        print(f"STDERR: {result.stderr}")
        
        # Lecture du résultat
        output_content = ""
        if os.path.exists(output_file):
            with open(output_file, 'r') as f:
                output_content = f.read()
        
        if result.returncode == 0:
            output = {
                "status": "completed",
                "stdout": result.stdout,
                "stderr": result.stderr,
                "results": output_content,
                "command": " ".join(cmd)
            }
        else:
            output = {
                "status": "failed",
                "stdout": result.stdout,
                "stderr": result.stderr,
                "results": output_content,
                "error": f"Nikto a échoué avec le code de retour {result.returncode}"
            }
        
        # Sauvegarde des résultats dans Redis
        redis_client.setex(f"nikto_result_{task_id}", 3600, json.dumps(output))
        
        # Création de l'entrée d'historique
        history_entry = {
            "task_id": task_id,
            "created_at": time.time(),
            "target": target,
            "port": port,
            "ssl": ssl,
            "plugins": plugins,
            "user_agent": user_agent,
            "cookies": cookies,
            "auth": auth,
            "timeout": timeout,
            "output_format": output_format,
            "status": output["status"],
            "result": output
        }
        
        # Ajout à l'historique Redis (limité à 50 entrées)
        redis_client.lpush("nikto_history", json.dumps(history_entry))
        redis_client.ltrim("nikto_history", 0, 49)
        
        # Nettoyage
        if os.path.exists(output_file):
            os.remove(output_file)
            
    except subprocess.TimeoutExpired:
        redis_client.setex(f"nikto_result_{task_id}", 3600, json.dumps({
            "status": "timeout",
            "error": "L'exécution de Nikto a dépassé le délai de 15 minutes"
        }))
    except Exception as e:
        redis_client.setex(f"nikto_result_{task_id}", 3600, json.dumps({
            "status": "error",
            "error": str(e)
        }))

@app.post("/execute", response_model=NiktoResponse)
async def execute_nikto(request: NiktoRequest):
    """Exécute Nikto"""
    task_id = str(uuid.uuid4())
    
    # Validation des données
    if not request.target:
        raise HTTPException(status_code=400, detail="La cible est requise")
    
    if request.output_format not in ["txt", "csv", "xml", "json"]:
        raise HTTPException(status_code=400, detail="Format de sortie non supporté")
    
    # Lancement de la tâche en arrière-plan
    thread = threading.Thread(
        target=run_nikto_task,
        args=(task_id, request.target, request.port, request.ssl,
              request.plugins, request.user_agent, request.cookies,
              request.auth, request.timeout, request.output_format)
    )
    thread.start()
    
    return NiktoResponse(
        task_id=task_id,
        status="running",
        message=f"Tâche Nikto lancée sur {request.target}:{request.port}"
    )

@app.get("/status/{task_id}")
async def get_status(task_id: str):
    """Récupère le statut d'une tâche"""
    result = redis_client.get(f"nikto_result_{task_id}")
    
    if not result:
        return {"status": "not_found", "message": "Tâche non trouvée"}
    
    return json.loads(result)

@app.get("/plugins")
async def list_plugins():
    """Liste les plugins disponibles"""
    try:
        result = subprocess.run(["nikto", "-list-plugins"], capture_output=True, text=True)
        if result.returncode == 0:
            plugins = result.stdout.strip().split('\n')
            return {"plugins": plugins}
        else:
            return {"error": "Impossible de lister les plugins"}
    except Exception as e:
        return {"error": str(e)}

@app.get("/health")
async def health_check():
    """Vérification de santé du service"""
    try:
        # Test de Nikto
        result = subprocess.run(["nikto", "-Version"], capture_output=True, text=True)
        if result.returncode == 0:
            return {"status": "healthy", "nikto_version": result.stdout.strip()}
        else:
            return {"status": "unhealthy", "error": "Nikto non disponible"}
    except Exception as e:
        return {"status": "unhealthy", "error": str(e)}

@app.get("/history")
async def get_history():
    """Récupère l'historique des scans Nikto"""
    try:
        history = redis_client.lrange("nikto_history", 0, -1)
        history_list = []
        for entry in history:
            try:
                history_list.append(json.loads(entry))
            except json.JSONDecodeError:
                continue
        return {"history": history_list}
    except Exception as e:
        return {"error": str(e)}

@app.get("/")
async def root():
    """Point d'entrée principal"""
    return {
        "service": "Nikto",
        "version": "1.0.0",
        "description": "Service de scan de vulnérabilités web avec Nikto",
        "output_formats": ["txt", "csv", "xml", "json"]
    }

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8007) 