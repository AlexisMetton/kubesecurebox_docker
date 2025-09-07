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

app = FastAPI(title="Enum4linux Service", version="1.0.0")

# Configuration Redis
redis_client = redis.Redis(host=os.getenv('REDIS_HOST', 'redis'), port=6379, decode_responses=True)

class Enum4linuxRequest(BaseModel):
    target: str
    username: Optional[str] = None
    password: Optional[str] = None
    domain: Optional[str] = None
    workgroup: Optional[str] = None
    enumerate_users: Optional[bool] = False
    enumerate_groups: Optional[bool] = False
    enumerate_shares: Optional[bool] = False
    enumerate_os: Optional[bool] = False
    enumerate_policies: Optional[bool] = False
    verbose: Optional[bool] = False
    output_file: Optional[str] = None

class Enum4linuxResponse(BaseModel):
    task_id: str
    status: str
    message: str

def run_enum4linux_task(task_id: str, target: str, username: str = None, password: str = None,
                        domain: str = None, workgroup: str = None, enumerate_users: bool = False,
                        enumerate_groups: bool = False, enumerate_shares: bool = False,
                        enumerate_os: bool = False, enumerate_policies: bool = False,
                        verbose: bool = False, output_file: str = None):
    """Exécute Enum4linux en arrière-plan"""
    try:
        output_file_path = f"/app/results/{task_id}_output.txt"
        
        # Construction de la commande Enum4linux
        cmd = ["enum4linux", target]
        
        # Ajout de l'authentification
        if username:
            cmd.extend(["-u", username])
        if password:
            cmd.extend(["-p", password])
        
        # Ajout du domaine
        if domain:
            cmd.extend(["-d", domain])
        
        # Ajout du groupe de travail
        if workgroup:
            cmd.extend(["-w", workgroup])
        
        # Ajout des options d'énumération
        if enumerate_users:
            cmd.extend(["-U"])
        if enumerate_groups:
            cmd.extend(["-G"])
        if enumerate_shares:
            cmd.extend(["-S"])
        if enumerate_os:
            cmd.extend(["-o"])
        if enumerate_policies:
            cmd.extend(["-P"])
        
        # Ajout du mode verbeux
        if verbose:
            cmd.extend(["-v"])
        
        # Ajout du fichier de sortie
        cmd.extend(["-o", output_file_path])
        
        # Exécution d'Enum4linux
        result = subprocess.run(cmd, capture_output=True, text=True, timeout=300)
        
        # Lecture du résultat
        output_content = ""
        if os.path.exists(output_file_path):
            with open(output_file_path, 'r') as f:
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
                "error": f"Enum4linux a échoué avec le code de retour {result.returncode}"
            }
        
        # Sauvegarde des résultats dans Redis
        redis_client.setex(f"enum4linux_result_{task_id}", 3600, json.dumps(output))
        
        # Création de l'entrée d'historique
        history_entry = {
            "task_id": task_id,
            "created_at": time.time(),
            "target": target,
            "username": username,
            "password": password,
            "domain": domain,
            "workgroup": workgroup,
            "enumerate_users": enumerate_users,
            "enumerate_groups": enumerate_groups,
            "enumerate_shares": enumerate_shares,
            "enumerate_os": enumerate_os,
            "enumerate_policies": enumerate_policies,
            "verbose": verbose,
            "output_file": output_file,
            "status": output["status"],
            "result": output
        }
        
        # Ajout à l'historique Redis (limité à 50 entrées)
        redis_client.lpush("enum4linux_history", json.dumps(history_entry))
        redis_client.ltrim("enum4linux_history", 0, 49)
        
        # Nettoyage
        if os.path.exists(output_file_path):
            os.remove(output_file_path)
            
    except subprocess.TimeoutExpired:
        redis_client.setex(f"enum4linux_result_{task_id}", 3600, json.dumps({
            "status": "timeout",
            "error": "L'exécution d'Enum4linux a dépassé le délai de 5 minutes"
        }))
    except Exception as e:
        redis_client.setex(f"enum4linux_result_{task_id}", 3600, json.dumps({
            "status": "error",
            "error": str(e)
        }))

@app.post("/execute", response_model=Enum4linuxResponse)
async def execute_enum4linux(request: Enum4linuxRequest):
    """Exécute Enum4linux"""
    task_id = str(uuid.uuid4())
    
    # Validation des données
    if not request.target:
        raise HTTPException(status_code=400, detail="La cible est requise")
    
    # Lancement de la tâche en arrière-plan
    thread = threading.Thread(
        target=run_enum4linux_task,
        args=(task_id, request.target, request.username, request.password,
              request.domain, request.workgroup, request.enumerate_users,
              request.enumerate_groups, request.enumerate_shares,
              request.enumerate_os, request.enumerate_policies,
              request.verbose, request.output_file)
    )
    thread.start()
    
    return Enum4linuxResponse(
        task_id=task_id,
        status="running",
        message=f"Tâche Enum4linux lancée sur {request.target}"
    )

@app.get("/status/{task_id}")
async def get_status(task_id: str):
    """Récupère le statut d'une tâche"""
    result = redis_client.get(f"enum4linux_result_{task_id}")
    
    if not result:
        return {"status": "not_found", "message": "Tâche non trouvée"}
    
    return json.loads(result)

@app.get("/health")
async def health_check():
    """Vérification de santé du service"""
    try:
        # Test d'Enum4linux
        result = subprocess.run(["enum4linux", "-h"], capture_output=True, text=True)
        if result.returncode == 0:
            return {"status": "healthy", "enum4linux_available": True}
        else:
            return {"status": "unhealthy", "error": "Enum4linux non disponible"}
    except Exception as e:
        return {"status": "unhealthy", "error": str(e)}

@app.get("/history")
async def get_history():
    """Récupère l'historique des scans Enum4linux"""
    try:
        history = redis_client.lrange("enum4linux_history", 0, -1)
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
        "service": "Enum4linux",
        "version": "1.0.0",
        "description": "Service d'énumération d'informations sur les systèmes Windows/Samba avec Enum4linux",
        "enumeration_options": ["users", "groups", "shares", "os", "policies"]
    }

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8009) 