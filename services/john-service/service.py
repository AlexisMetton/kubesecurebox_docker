import os
import subprocess
import json
import uuid
import redis
from fastapi import FastAPI, HTTPException
from pydantic import BaseModel
from typing import Optional
import asyncio
import threading
import time

app = FastAPI(title="John the Ripper Service", version="1.0.0")

# Configuration Redis
redis_client = redis.Redis(host=os.getenv('REDIS_HOST', 'redis'), port=6379, decode_responses=True)

class JohnRequest(BaseModel):
    hash_file: str
    wordlist: Optional[str] = None
    format: Optional[str] = None
    session: Optional[str] = None
    # Nouvelles options de bruteforce
    mode: Optional[str] = "wordlist"  # wordlist, incremental, mask, rules
    mask: Optional[str] = None  # Pour le mode mask (ex: ?a?a?a?a?a?a)
    incremental_charset: Optional[str] = "ASCII"  # ASCII, Alnum, Alpha, Lower, Upper, Digits
    rules: Optional[bool] = False  # Appliquer les règles de transformation
    max_length: Optional[int] = 8  # Longueur maximale pour incrémental
    min_length: Optional[int] = 1  # Longueur minimale pour incrémental

class JohnResponse(BaseModel):
    task_id: str
    status: str
    message: str

def run_john_task(task_id: str, hash_file: str, wordlist: str = None, format: str = None, session: str = None, 
                 mode: str = "wordlist", mask: str = None, incremental_charset: str = "ASCII", 
                 rules: bool = False, max_length: int = 8, min_length: int = 1):
    """Exécute John the Ripper en arrière-plan avec options de bruteforce"""
    try:
        # Création du répertoire de résultats s'il n'existe pas
        os.makedirs("/app/results", exist_ok=True)
        
        # Création du fichier de hash temporaire
        hash_file_path = f"/app/results/{task_id}_hashes.txt"
        with open(hash_file_path, 'w') as f:
            f.write(hash_file)
        
        # Construction de la commande John selon le mode
        cmd = ["john"]
        
        if session:
            cmd.extend(["--session", session])
        else:
            cmd.extend(["--session", task_id])
        
        if format:
            cmd.extend(["--format", format])
        
        # Configuration selon le mode de bruteforce
        if mode == "wordlist":
            if wordlist:
                cmd.extend(["--wordlist", wordlist])
            else:
                cmd.extend(["--wordlist", "/usr/share/wordlists/rockyou.txt"])
            
            if rules:
                cmd.append("--rules")
                
        elif mode == "incremental":
            cmd.extend(["--incremental", incremental_charset])
            if min_length > 1:
                cmd.extend(["--min-length", str(min_length)])
            if max_length < 8:
                cmd.extend(["--max-length", str(max_length)])
                
        elif mode == "mask":
            if mask:
                cmd.extend(["--mask", mask])
            else:
                # Masque par défaut : 6 caractères alphanumériques
                cmd.extend(["--mask", "?a?a?a?a?a?a"])
        
        elif mode == "rules":
            if wordlist:
                cmd.extend(["--wordlist", wordlist])
            else:
                cmd.extend(["--wordlist", "/usr/share/wordlists/rockyou.txt"])
            cmd.append("--rules")
        
        cmd.append(hash_file_path)
        
        # Exécution de John
        print(f"Exécution de la commande: {' '.join(cmd)}")
        result = subprocess.run(cmd, capture_output=True, text=True, timeout=600)  # 10 minutes timeout
        
        print(f"Code de retour: {result.returncode}")
        print(f"STDOUT: {result.stdout}")
        print(f"STDERR: {result.stderr}")
        
        # Récupération des résultats
        if result.returncode == 0:
            # Récupération des mots de passe crackés
            show_cmd = ["john", "--show", hash_file_path]
            show_result = subprocess.run(show_cmd, capture_output=True, text=True)
            
            output = {
                "status": "completed",
                "mode": mode,
                "stdout": result.stdout,
                "stderr": result.stderr,
                "cracked_passwords": show_result.stdout if show_result.returncode == 0 else "Aucun mot de passe cracké",
                "command": ' '.join(cmd)
            }
        else:
            output = {
                "status": "failed",
                "mode": mode,
                "stdout": result.stdout,
                "stderr": result.stderr,
                "error": f"John a échoué avec le code de retour {result.returncode}",
                "command": ' '.join(cmd)
            }
        
        # Sauvegarde des résultats dans Redis
        redis_client.setex(f"john_result_{task_id}", 3600, json.dumps(output))
        
        # Sauvegarde dans l'historique
        history_entry = {
            "task_id": task_id,
            "created_at": time.strftime("%Y-%m-%d %H:%M:%S"),
            "hash_file": hash_file[:100] + "..." if len(hash_file) > 100 else hash_file,
            "mode": mode,
            "wordlist": wordlist,
            "format": format,
            "session": session,
            "mask": mask,
            "incremental_charset": incremental_charset,
            "rules": rules,
            "status": output["status"],
            "result": output
        }
        
        # Ajouter à l'historique (garder les 50 dernières entrées)
        history_key = "john_history"
        history = redis_client.lrange(history_key, 0, -1)
        history.append(json.dumps(history_entry))
        if len(history) > 50:
            redis_client.ltrim(history_key, 1, -1)
        redis_client.lpush(history_key, json.dumps(history_entry))
        
        # Nettoyage
        if os.path.exists(hash_file_path):
            os.remove(hash_file_path)
            
    except subprocess.TimeoutExpired:
        redis_client.setex(f"john_result_{task_id}", 3600, json.dumps({
            "status": "timeout",
            "error": "L'exécution de John a dépassé le délai de 10 minutes"
        }))
    except Exception as e:
        redis_client.setex(f"john_result_{task_id}", 3600, json.dumps({
            "status": "error",
            "error": str(e)
        }))

@app.post("/execute", response_model=JohnResponse)
async def execute_john(request: JohnRequest):
    """Exécute John the Ripper avec options de bruteforce"""
    task_id = str(uuid.uuid4())
    
    # Validation des données
    if not request.hash_file:
        raise HTTPException(status_code=400, detail="Le fichier de hash est requis")
    
    # Validation du mode
    if request.mode not in ["wordlist", "incremental", "mask", "rules"]:
        raise HTTPException(status_code=400, detail="Mode invalide. Options: wordlist, incremental, mask, rules")
    
    # Validation du mode mask
    if request.mode == "mask" and not request.mask:
        request.mask = "?a?a?a?a?a?a"  # Masque par défaut
    
    # Lancement de la tâche en arrière-plan
    thread = threading.Thread(
        target=run_john_task,
        args=(task_id, request.hash_file, request.wordlist, request.format, request.session,
              request.mode, request.mask, request.incremental_charset, request.rules,
              request.max_length, request.min_length)
    )
    thread.start()
    
    return JohnResponse(
        task_id=task_id,
        status="running",
        message=f"Tâche John the Ripper lancée en mode {request.mode}"
    )

@app.get("/status/{task_id}")
async def get_status(task_id: str):
    """Récupère le statut d'une tâche"""
    result = redis_client.get(f"john_result_{task_id}")
    
    if not result:
        return {"status": "not_found", "message": "Tâche non trouvée"}
    
    return json.loads(result)

@app.get("/health")
async def health_check():
    """Vérification de santé du service"""
    try:
        # Test de John
        result = subprocess.run(["john", "--version"], capture_output=True, text=True)
        if result.returncode == 0:
            return {"status": "healthy", "john_version": result.stdout.strip()}
        else:
            return {"status": "unhealthy", "error": "John non disponible"}
    except Exception as e:
        return {"status": "unhealthy", "error": str(e)}

@app.get("/wordlists")
async def get_available_wordlists():
    """Récupère la liste des wordlists disponibles"""
    try:
        wordlists = []
        wordlist_dir = "/usr/share/wordlists"
        if os.path.exists(wordlist_dir):
            for file in os.listdir(wordlist_dir):
                if file.endswith('.txt'):
                    file_path = os.path.join(wordlist_dir, file)
                    size = os.path.getsize(file_path)
                    wordlists.append({
                        "name": file,
                        "path": f"/usr/share/wordlists/{file}",
                        "size_mb": round(size / (1024 * 1024), 2)
                    })
        return {"wordlists": wordlists}
    except Exception as e:
        return {"wordlists": [], "error": str(e)}

@app.get("/history")
async def get_history():
    """Récupère l'historique des exécutions"""
    try:
        history_key = "john_history"
        history_data = redis_client.lrange(history_key, 0, -1)
        history = [json.loads(entry) for entry in history_data]
        return {"history": history}
    except Exception as e:
        return {"history": [], "error": str(e)}

@app.get("/")
async def root():
    """Point d'entrée principal"""
    return {
        "service": "John the Ripper",
        "version": "1.0.0",
        "description": "Service de crackage de mots de passe avec John the Ripper",
        "modes": {
            "wordlist": "Utilise une liste de mots prédéfinie",
            "incremental": "Génère des mots de passe de manière incrémentale",
            "mask": "Utilise des masques pour générer des mots de passe",
            "rules": "Applique des règles de transformation aux wordlists"
        }
    }

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8004) 