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

app = FastAPI(title="CrackMapExec Service", version="1.0.0")

# Configuration Redis
redis_client = redis.Redis(host=os.getenv('REDIS_HOST', 'redis'), port=6379, decode_responses=True)

class CrackMapExecRequest(BaseModel):
    target: str
    protocol: str = "smb"  # smb, ssh, winrm, mssql, ldap
    username: Optional[str] = None
    password: Optional[str] = None
    hash: Optional[str] = None
    domain: Optional[str] = None
    command: Optional[str] = None
    module: Optional[str] = None
    options: Optional[str] = None
    verbose: Optional[bool] = False
    output_format: Optional[str] = "json"  # json, csv, table

class CrackMapExecResponse(BaseModel):
    task_id: str
    status: str
    message: str

def run_crackmapexec_task(task_id: str, target: str, protocol: str = "smb", username: str = None,
                          password: str = None, hash: str = None, domain: str = None,
                          command: str = None, module: str = None, options: str = None,
                          verbose: bool = False, output_format: str = "json"):
    """Exécute CrackMapExec en arrière-plan"""
    try:
        output_file = f"/app/results/{task_id}_output.txt"
        
        # Construction de la commande CrackMapExec
        cmd = ["crackmapexec", protocol, target]
        
        # Ajout de l'authentification
        if username:
            cmd.extend(["-u", username])
        if password:
            cmd.extend(["-p", password])
        if hash:
            cmd.extend(["-H", hash])
        if domain:
            cmd.extend(["-d", domain])
        
        # Ajout de la commande
        if command:
            cmd.extend(["-x", command])
        
        # Ajout du module
        if module:
            cmd.extend(["-M", module])
        
        # Ajout des options
        if options:
            cmd.extend(options.split())
        
        # Ajout du mode verbeux
        if verbose:
            cmd.extend(["-v"])
        
        # Ajout du format de sortie
        if output_format == "csv":
            cmd.extend(["--output-format", "csv"])
        elif output_format == "table":
            cmd.extend(["--output-format", "table"])
        else:
            cmd.extend(["--output-format", "json"])
        
        # Ajout du fichier de sortie
        cmd.extend(["-o", output_file])
        
        # Exécution de CrackMapExec
        result = subprocess.run(cmd, capture_output=True, text=True, timeout=300)
        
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
                "error": f"CrackMapExec a échoué avec le code de retour {result.returncode}"
            }
        
        # Sauvegarde des résultats dans Redis
        redis_client.setex(f"crackmapexec_result_{task_id}", 3600, json.dumps(output))
        
        # Création de l'entrée d'historique
        history_entry = {
            "task_id": task_id,
            "created_at": time.time(),
            "target": target,
            "protocol": protocol,
            "username": username,
            "password": password,
            "hash": hash,
            "domain": domain,
            "command": command,
            "module": module,
            "options": options,
            "verbose": verbose,
            "output_format": output_format,
            "status": output["status"],
            "result": output
        }
        
        # Ajout à l'historique Redis (limité à 50 entrées)
        redis_client.lpush("crackmapexec_history", json.dumps(history_entry))
        redis_client.ltrim("crackmapexec_history", 0, 49)
        
        # Nettoyage
        if os.path.exists(output_file):
            os.remove(output_file)
            
    except subprocess.TimeoutExpired:
        redis_client.setex(f"crackmapexec_result_{task_id}", 3600, json.dumps({
            "status": "timeout",
            "error": "L'exécution de CrackMapExec a dépassé le délai de 5 minutes"
        }))
    except Exception as e:
        redis_client.setex(f"crackmapexec_result_{task_id}", 3600, json.dumps({
            "status": "error",
            "error": str(e)
        }))

@app.post("/execute", response_model=CrackMapExecResponse)
async def execute_crackmapexec(request: CrackMapExecRequest):
    """Exécute CrackMapExec"""
    task_id = str(uuid.uuid4())
    
    # Validation des données
    if not request.target:
        raise HTTPException(status_code=400, detail="La cible est requise")
    
    if request.protocol not in ["smb", "ssh", "winrm", "mssql", "ldap"]:
        raise HTTPException(status_code=400, detail="Protocole non supporté")
    
    if request.output_format not in ["json", "csv", "table"]:
        raise HTTPException(status_code=400, detail="Format de sortie non supporté")
    
    # Lancement de la tâche en arrière-plan
    thread = threading.Thread(
        target=run_crackmapexec_task,
        args=(task_id, request.target, request.protocol, request.username,
              request.password, request.hash, request.domain,
              request.command, request.module, request.options,
              request.verbose, request.output_format)
    )
    thread.start()
    
    return CrackMapExecResponse(
        task_id=task_id,
        status="running",
        message=f"Tâche CrackMapExec ({request.protocol}) lancée sur {request.target}"
    )

@app.get("/status/{task_id}")
async def get_status(task_id: str):
    """Récupère le statut d'une tâche"""
    result = redis_client.get(f"crackmapexec_result_{task_id}")
    
    if not result:
        return {"status": "not_found", "message": "Tâche non trouvée"}
    
    return json.loads(result)

@app.get("/modules/{protocol}")
async def list_modules(protocol: str):
    """Liste les modules disponibles pour un protocole"""
    try:
        cmd = ["crackmapexec", protocol, "--list-modules"]
        result = subprocess.run(cmd, capture_output=True, text=True)
        if result.returncode == 0:
            modules = result.stdout.strip().split('\n')
            return {"protocol": protocol, "modules": modules}
        else:
            return {"error": f"Impossible de lister les modules pour {protocol}"}
    except Exception as e:
        return {"error": str(e)}

@app.get("/health")
async def health_check():
    """Vérification de santé du service"""
    try:
        # Test de CrackMapExec
        result = subprocess.run(["crackmapexec", "--version"], capture_output=True, text=True)
        if result.returncode == 0:
            return {"status": "healthy", "crackmapexec_version": result.stdout.strip()}
        else:
            return {"status": "unhealthy", "error": "CrackMapExec non disponible"}
    except Exception as e:
        return {"status": "unhealthy", "error": str(e)}

@app.get("/history")
async def get_history():
    """Récupère l'historique des scans CrackMapExec"""
    try:
        history = redis_client.lrange("crackmapexec_history", 0, -1)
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
        "service": "CrackMapExec",
        "version": "1.0.0",
        "description": "Service d'exploitation et de post-exploitation avec CrackMapExec",
        "protocols": ["smb", "ssh", "winrm", "mssql", "ldap"],
        "output_formats": ["json", "csv", "table"]
    }

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8010) 