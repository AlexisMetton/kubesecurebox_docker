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

app = FastAPI(title="Aircrack-ng Service", version="1.0.0")

# Configuration Redis
redis_client = redis.Redis(host=os.getenv('REDIS_HOST', 'redis'), port=6379, decode_responses=True)

class AircrackRequest(BaseModel):
    command: str  # airodump, aireplay, aircrack, etc.
    interface: Optional[str] = None
    target: Optional[str] = None
    wordlist: Optional[str] = None
    capture_file: Optional[str] = None
    options: Optional[str] = None

class AircrackResponse(BaseModel):
    task_id: str
    status: str
    message: str

def run_aircrack_task(task_id: str, command: str, interface: str = None, target: str = None, 
                     wordlist: str = None, capture_file: str = None, options: str = None):
    """Exécute Aircrack-ng en arrière-plan"""
    try:
        output_file = f"/app/results/{task_id}_output.txt"
        
        # Construction de la commande selon le type
        if command == "airodump":
            cmd = ["airodump-ng"]
            if interface:
                cmd.extend(["-i", interface])
            if target:
                cmd.extend(["--bssid", target])
            cmd.extend(["-w", f"/app/results/{task_id}_capture"])
            
        elif command == "aireplay":
            cmd = ["aireplay-ng"]
            if interface:
                cmd.extend(["-i", interface])
            if target:
                cmd.extend(["--bssid", target])
            if options:
                cmd.extend(options.split())
                
        elif command == "aircrack":
            cmd = ["aircrack-ng"]
            if capture_file:
                cmd.append(capture_file)
            if wordlist:
                cmd.extend(["-w", wordlist])
            if options:
                cmd.extend(options.split())
                
        elif command == "airmon":
            cmd = ["airmon-ng"]
            if interface:
                cmd.extend(["start", interface])
            if options:
                cmd.extend(options.split())
                
        else:
            raise ValueError(f"Commande non supportée: {command}")
        
        # Exécution de la commande
        with open(output_file, 'w') as f:
            result = subprocess.run(cmd, stdout=f, stderr=f, text=True, timeout=300)
        
        # Lecture du résultat
        with open(output_file, 'r') as f:
            output_content = f.read()
        
        if result.returncode == 0:
            output = {
                "status": "completed",
                "stdout": output_content,
                "command": " ".join(cmd)
            }
        else:
            output = {
                "status": "failed",
                "stdout": output_content,
                "stderr": result.stderr,
                "error": f"Commande a échoué avec le code de retour {result.returncode}"
            }
        
        # Sauvegarde des résultats dans Redis
        redis_client.setex(f"aircrack_result_{task_id}", 3600, json.dumps(output))
        
        # Sauvegarde dans l'historique
        history_entry = {
            "task_id": task_id,
            "created_at": time.strftime("%Y-%m-%d %H:%M:%S"),
            "command": command,
            "interface": interface,
            "target": target,
            "wordlist": wordlist,
            "capture_file": capture_file,
            "options": options,
            "status": output["status"],
            "result": output
        }
        
        # Ajouter à l'historique (garder les 50 dernières entrées)
        history_key = "aircrack_history"
        history = redis_client.lrange(history_key, 0, -1)
        history.append(json.dumps(history_entry))
        if len(history) > 50:
            redis_client.ltrim(history_key, 1, -1)
        redis_client.lpush(history_key, json.dumps(history_entry))
        
        # Nettoyage
        if os.path.exists(output_file):
            os.remove(output_file)
            
    except subprocess.TimeoutExpired:
        redis_client.setex(f"aircrack_result_{task_id}", 3600, json.dumps({
            "status": "timeout",
            "error": "L'exécution a dépassé le délai de 5 minutes"
        }))
    except Exception as e:
        redis_client.setex(f"aircrack_result_{task_id}", 3600, json.dumps({
            "status": "error",
            "error": str(e)
        }))

@app.post("/execute", response_model=AircrackResponse)
async def execute_aircrack(request: AircrackRequest):
    """Exécute Aircrack-ng"""
    task_id = str(uuid.uuid4())
    
    # Validation des données
    if not request.command:
        raise HTTPException(status_code=400, detail="La commande est requise")
    
    # Lancement de la tâche en arrière-plan
    thread = threading.Thread(
        target=run_aircrack_task,
        args=(task_id, request.command, request.interface, request.target, 
              request.wordlist, request.capture_file, request.options)
    )
    thread.start()
    
    return AircrackResponse(
        task_id=task_id,
        status="running",
        message=f"Tâche Aircrack-ng ({request.command}) lancée"
    )

@app.get("/status/{task_id}")
async def get_status(task_id: str):
    """Récupère le statut d'une tâche"""
    result = redis_client.get(f"aircrack_result_{task_id}")
    
    if not result:
        return {"status": "not_found", "message": "Tâche non trouvée"}
    
    return json.loads(result)

@app.get("/interfaces")
async def list_interfaces():
    """Liste les interfaces réseau disponibles"""
    try:
        result = subprocess.run(["iwconfig"], capture_output=True, text=True)
        if result.returncode == 0:
            return {"interfaces": result.stdout}
        else:
            return {"error": "Impossible de lister les interfaces"}
    except Exception as e:
        return {"error": str(e)}

@app.get("/health")
async def health_check():
    """Vérification de santé du service"""
    try:
        # Test d'Aircrack-ng
        result = subprocess.run(["aircrack-ng", "--version"], capture_output=True, text=True)
        if result.returncode == 0:
            return {"status": "healthy", "aircrack_version": result.stdout.strip()}
        else:
            return {"status": "unhealthy", "error": "Aircrack-ng non disponible"}
    except Exception as e:
        return {"status": "unhealthy", "error": str(e)}

@app.get("/history")
async def get_history():
    """Récupère l'historique des exécutions"""
    try:
        history_key = "aircrack_history"
        history_data = redis_client.lrange(history_key, 0, -1)
        history = [json.loads(entry) for entry in history_data]
        return {"history": history}
    except Exception as e:
        return {"history": [], "error": str(e)}

@app.get("/")
async def root():
    """Point d'entrée principal"""
    return {
        "service": "Aircrack-ng",
        "version": "1.0.0",
        "description": "Service d'audit de sécurité WiFi avec Aircrack-ng",
        "commands": ["airodump", "aireplay", "aircrack", "airmon"]
    }

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8005) 