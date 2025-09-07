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

app = FastAPI(title="GoBuster Service", version="1.0.0")

# Configuration Redis
redis_client = redis.Redis(host=os.getenv('REDIS_HOST', 'redis'), port=6379, decode_responses=True)

class GobusterRequest(BaseModel):
    url: str
    mode: str = "dir"  # dir, dns, fuzz, s3, vhost
    wordlist: Optional[str] = None
    extensions: Optional[str] = None
    threads: Optional[int] = 10
    timeout: Optional[int] = 10
    user_agent: Optional[str] = None
    cookies: Optional[str] = None
    headers: Optional[str] = None
    status_codes: Optional[str] = None
    exclude_status_codes: Optional[str] = None

class GobusterResponse(BaseModel):
    task_id: str
    status: str
    message: str

def run_gobuster_task(task_id: str, url: str, mode: str = "dir", wordlist: str = None, 
                     extensions: str = None, threads: int = 10, timeout: int = 10,
                     user_agent: str = None, cookies: str = None, headers: str = None,
                     status_codes: str = None, exclude_status_codes: str = None):
    """Exécute GoBuster en arrière-plan"""
    try:
        output_file = f"/app/results/{task_id}_output.txt"
        
        # Construction de la commande GoBuster
        cmd = ["gobuster", mode, "-u", url]
        
        # Ajout des paramètres optionnels
        if wordlist:
            cmd.extend(["-w", wordlist])
        else:
            # Wordlist par défaut
            cmd.extend(["-w", "/usr/share/wordlists/dirb/common.txt"])
        
        if extensions:
            cmd.extend(["-x", extensions])
        
        if threads:
            cmd.extend(["-t", str(threads)])
        
        if timeout:
            cmd.extend(["--timeout", str(timeout)])
        
        if user_agent:
            cmd.extend(["-a", user_agent])
        
        if cookies:
            cmd.extend(["-c", cookies])
        
        if headers:
            cmd.extend(["-H", headers])
        
        if status_codes:
            cmd.extend(["-s", status_codes])
        
        if exclude_status_codes:
            cmd.extend(["--exclude-status-codes", exclude_status_codes])
        
        # Ajout du fichier de sortie
        cmd.extend(["-o", output_file])
        
        # Exécution de GoBuster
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
                "error": f"GoBuster a échoué avec le code de retour {result.returncode}"
            }
        
        # Sauvegarde des résultats dans Redis
        redis_client.setex(f"gobuster_result_{task_id}", 3600, json.dumps(output))
        
        # Sauvegarde dans l'historique
        history_entry = {
            "task_id": task_id,
            "created_at": time.strftime("%Y-%m-%d %H:%M:%S"),
            "url": url,
            "mode": mode,
            "wordlist": wordlist,
            "extensions": extensions,
            "threads": threads,
            "timeout": timeout,
            "user_agent": user_agent,
            "cookies": cookies,
            "headers": headers,
            "status_codes": status_codes,
            "exclude_status_codes": exclude_status_codes,
            "status": output["status"],
            "result": output
        }
        
        # Ajouter à l'historique (garder les 50 dernières entrées)
        history_key = "gobuster_history"
        history = redis_client.lrange(history_key, 0, -1)
        history.append(json.dumps(history_entry))
        if len(history) > 50:
            redis_client.ltrim(history_key, 1, -1)
        redis_client.lpush(history_key, json.dumps(history_entry))
        
        # Nettoyage
        if os.path.exists(output_file):
            os.remove(output_file)
            
    except subprocess.TimeoutExpired:
        redis_client.setex(f"gobuster_result_{task_id}", 3600, json.dumps({
            "status": "timeout",
            "error": "L'exécution de GoBuster a dépassé le délai de 10 minutes"
        }))
    except Exception as e:
        redis_client.setex(f"gobuster_result_{task_id}", 3600, json.dumps({
            "status": "error",
            "error": str(e)
        }))

@app.post("/execute", response_model=GobusterResponse)
async def execute_gobuster(request: GobusterRequest):
    """Exécute GoBuster"""
    task_id = str(uuid.uuid4())
    
    # Validation des données
    if not request.url:
        raise HTTPException(status_code=400, detail="L'URL est requise")
    
    if request.mode not in ["dir", "dns", "fuzz", "s3", "vhost"]:
        raise HTTPException(status_code=400, detail="Mode non supporté")
    
    # Lancement de la tâche en arrière-plan
    thread = threading.Thread(
        target=run_gobuster_task,
        args=(task_id, request.url, request.mode, request.wordlist, 
              request.extensions, request.threads, request.timeout,
              request.user_agent, request.cookies, request.headers,
              request.status_codes, request.exclude_status_codes)
    )
    thread.start()
    
    return GobusterResponse(
        task_id=task_id,
        status="running",
        message=f"Tâche GoBuster ({request.mode}) lancée sur {request.url}"
    )

@app.get("/status/{task_id}")
async def get_status(task_id: str):
    """Récupère le statut d'une tâche"""
    result = redis_client.get(f"gobuster_result_{task_id}")
    
    if not result:
        return {"status": "not_found", "message": "Tâche non trouvée"}
    
    return json.loads(result)

@app.get("/wordlists")
async def list_wordlists():
    """Liste les wordlists disponibles"""
    wordlists = [
        "/usr/share/wordlists/dirb/common.txt",
        "/usr/share/wordlists/dirb/big.txt",
        "/usr/share/wordlists/dirb/vulns/",
        "/usr/share/wordlists/SecLists/Discovery/Web-Content/common.txt",
        "/usr/share/wordlists/SecLists/Discovery/Web-Content/directory-list-2.3-medium.txt"
    ]
    return {"wordlists": wordlists}

@app.get("/health")
async def health_check():
    """Vérification de santé du service"""
    try:
        # Test de GoBuster
        result = subprocess.run(["gobuster", "version"], capture_output=True, text=True)
        if result.returncode == 0:
            return {"status": "healthy", "gobuster_version": result.stdout.strip()}
        else:
            return {"status": "unhealthy", "error": "GoBuster non disponible"}
    except Exception as e:
        return {"status": "unhealthy", "error": str(e)}

@app.get("/history")
async def get_history():
    """Récupère l'historique des exécutions"""
    try:
        history_key = "gobuster_history"
        history_data = redis_client.lrange(history_key, 0, -1)
        history = [json.loads(entry) for entry in history_data]
        return {"history": history}
    except Exception as e:
        return {"history": [], "error": str(e)}

@app.get("/")
async def root():
    """Point d'entrée principal"""
    return {
        "service": "GoBuster",
        "version": "1.0.0",
        "description": "Service de découverte de répertoires et sous-domaines avec GoBuster",
        "modes": ["dir", "dns", "fuzz", "s3", "vhost"]
    }

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8006) 