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

app = FastAPI(title="WPScan Service", version="1.0.0")

# Configuration Redis
redis_client = redis.Redis(host=os.getenv('REDIS_HOST', 'redis'), port=6379, decode_responses=True)

class WPScanRequest(BaseModel):
    url: str
    username: Optional[str] = None
    password: Optional[str] = None
    enumerate: Optional[str] = None  # u, p, t, tt, cb, dbe
    plugins: Optional[bool] = False
    themes: Optional[bool] = False
    users: Optional[bool] = False
    api_token: Optional[str] = None
    random_user_agent: Optional[bool] = False
    verbose: Optional[bool] = False
    output_format: Optional[str] = "json"  # json, cli, cli-no-color

class WPScanResponse(BaseModel):
    task_id: str
    status: str
    message: str

def run_wpscan_task(task_id: str, url: str, username: str = None, password: str = None,
                    enumerate: str = None, plugins: bool = False, themes: bool = False,
                    users: bool = False, api_token: str = None, random_user_agent: bool = False,
                    verbose: bool = False, output_format: str = "json"):
    """Exécute WPScan en arrière-plan"""
    try:
        output_file = f"/app/results/{task_id}_output.{output_format}"
        
        # Construction de la commande WPScan
        cmd = ["wpscan", "--url", url]
        
        # Ajout de l'authentification
        if username and password:
            cmd.extend(["--username", username, "--password", password])
        
        # Ajout de l'énumération
        if enumerate:
            cmd.extend(["--enumerate", enumerate])
        
        # Ajout des options d'énumération
        if plugins:
            cmd.extend(["--enumerate", "p"])
        if themes:
            cmd.extend(["--enumerate", "t"])
        if users:
            cmd.extend(["--enumerate", "u"])
        
        # Ajout du token API
        if api_token:
            cmd.extend(["--api-token", api_token])
        
        # Ajout de l'user agent aléatoire
        if random_user_agent:
            cmd.extend(["--random-user-agent"])
        
        # Ajout du mode verbeux
        if verbose:
            cmd.extend(["--verbose"])
        
        # Ajout du format de sortie
        if output_format == "cli":
            cmd.extend(["--format", "cli"])
        elif output_format == "cli-no-color":
            cmd.extend(["--format", "cli-no-color"])
        else:
            cmd.extend(["--format", "json"])
        
        # Ajout du fichier de sortie
        cmd.extend(["--output", output_file])
        
        # Exécution de WPScan
        result = subprocess.run(cmd, capture_output=True, text=True, timeout=600)
        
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
                "error": f"WPScan a échoué avec le code de retour {result.returncode}"
            }
        
        # Sauvegarde des résultats dans Redis
        redis_client.setex(f"wpscan_result_{task_id}", 3600, json.dumps(output))
        
        # Création de l'entrée d'historique
        history_entry = {
            "task_id": task_id,
            "created_at": time.time(),
            "url": url,
            "username": username,
            "password": password,
            "enumerate": enumerate,
            "plugins": plugins,
            "themes": themes,
            "users": users,
            "api_token": api_token,
            "random_user_agent": random_user_agent,
            "verbose": verbose,
            "output_format": output_format,
            "status": output["status"],
            "result": output
        }
        
        # Ajout à l'historique Redis (limité à 50 entrées)
        redis_client.lpush("wpscan_history", json.dumps(history_entry))
        redis_client.ltrim("wpscan_history", 0, 49)
        
        # Nettoyage
        if os.path.exists(output_file):
            os.remove(output_file)
            
    except subprocess.TimeoutExpired:
        redis_client.setex(f"wpscan_result_{task_id}", 3600, json.dumps({
            "status": "timeout",
            "error": "L'exécution de WPScan a dépassé le délai de 10 minutes"
        }))
    except Exception as e:
        redis_client.setex(f"wpscan_result_{task_id}", 3600, json.dumps({
            "status": "error",
            "error": str(e)
        }))

@app.post("/execute", response_model=WPScanResponse)
async def execute_wpscan(request: WPScanRequest):
    """Exécute WPScan"""
    task_id = str(uuid.uuid4())
    
    # Validation des données
    if not request.url:
        raise HTTPException(status_code=400, detail="L'URL est requise")
    
    if request.output_format not in ["json", "cli", "cli-no-color"]:
        raise HTTPException(status_code=400, detail="Format de sortie non supporté")
    
    # Lancement de la tâche en arrière-plan
    thread = threading.Thread(
        target=run_wpscan_task,
        args=(task_id, request.url, request.username, request.password,
              request.enumerate, request.plugins, request.themes,
              request.users, request.api_token, request.random_user_agent,
              request.verbose, request.output_format)
    )
    thread.start()
    
    return WPScanResponse(
        task_id=task_id,
        status="running",
        message=f"Tâche WPScan lancée sur {request.url}"
    )

@app.get("/status/{task_id}")
async def get_status(task_id: str):
    """Récupère le statut d'une tâche"""
    result = redis_client.get(f"wpscan_result_{task_id}")
    
    if not result:
        return {"status": "not_found", "message": "Tâche non trouvée"}
    
    return json.loads(result)

@app.get("/health")
async def health_check():
    """Vérification de santé du service"""
    try:
        # Test de WPScan
        result = subprocess.run(["wpscan", "--version"], capture_output=True, text=True)
        if result.returncode == 0:
            return {"status": "healthy", "wpscan_version": result.stdout.strip()}
        else:
            return {"status": "unhealthy", "error": "WPScan non disponible"}
    except Exception as e:
        return {"status": "unhealthy", "error": str(e)}

@app.get("/history")
async def get_history():
    """Récupère l'historique des scans WPScan"""
    try:
        history = redis_client.lrange("wpscan_history", 0, -1)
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
        "service": "WPScan",
        "version": "1.0.0",
        "description": "Service de scan de vulnérabilités WordPress avec WPScan",
        "output_formats": ["json", "cli", "cli-no-color"],
        "enumeration_options": ["u", "p", "t", "tt", "cb", "dbe"]
    }

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8008) 