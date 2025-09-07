from fastapi import FastAPI, HTTPException
import subprocess
import asyncio
import json
import uuid
import redis
from marshmallow import Schema, fields, ValidationError
import logging
import os
from datetime import datetime

# Configuration du logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

app = FastAPI(title="SQLMap Service", version="1.0.0")

# Configuration Redis
redis_client = redis.Redis(host='redis', port=6379, decode_responses=True)

# Schéma Marshmallow pour la validation
class SQLMapTaskSchema(Schema):
    url = fields.Str(required=True, description="URL cible")
    data = fields.Str(missing="", description="Données POST")
    level = fields.Int(missing=1, description="Niveau de test (1-5)")
    risk = fields.Int(missing=1, description="Niveau de risque (1-3)")
    options = fields.Str(missing="--batch", description="Options SQLMap")

class SQLMapTask:
    def __init__(self, url, data="", level=1, risk=1, options="--batch"):
        self.task_id = str(uuid.uuid4())
        self.url = url
        self.data = data
        self.level = level
        self.risk = risk
        self.options = options
        self.status = "pending"
        self.result = None
        self.error = None
        self.created_at = datetime.now().isoformat()
        self.completed_at = None

# Stockage des tâches en mémoire
tasks = {}

@app.get("/health")
async def health_check():
    return {"status": "healthy", "service": "sqlmap"}

@app.post("/execute")
async def execute_sqlmap(task_data: dict):
    try:
        # Validation avec Marshmallow
        schema = SQLMapTaskSchema()
        validated_data = schema.load(task_data)
        
        task = SQLMapTask(
            url=validated_data['url'],
            data=validated_data['data'],
            level=validated_data['level'],
            risk=validated_data['risk'],
            options=validated_data['options']
        )
        
        tasks[task.task_id] = task
        
        # Démarrer l'exécution en arrière-plan
        asyncio.create_task(run_sqlmap_scan(task))
        
        return {
            "task_id": task.task_id,
            "status": "started",
            "message": f"Scan SQLMap démarré sur {task.url}"
        }
        
    except ValidationError as e:
        raise HTTPException(status_code=400, detail=f"Données invalides: {e.messages}")
    except Exception as e:
        logger.error(f"Erreur lors de l'exécution de SQLMap: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))

async def run_sqlmap_scan(task: SQLMapTask):
    try:
        task.status = "running"
        
        # Construire la commande SQLMap
        cmd = f"sqlmap -u '{task.url}' --level={task.level} --risk={task.risk} {task.options}"
        
        if task.data:
            cmd += f" --data='{task.data}'"
        
        logger.info(f"Exécution de la commande: {cmd}")
        
        # Exécuter SQLMap
        process = await asyncio.create_subprocess_shell(
            cmd,
            stdout=asyncio.subprocess.PIPE,
            stderr=asyncio.subprocess.PIPE
        )
        
        stdout, stderr = await process.communicate()
        
        if process.returncode == 0:
            task.status = "completed"
            task.result = stdout.decode('utf-8', errors='ignore')
            task.completed_at = datetime.now().isoformat()
            logger.info(f"Scan SQLMap terminé avec succès sur {task.url}")
        else:
            task.status = "failed"
            task.error = stderr.decode('utf-8', errors='ignore')
            task.completed_at = datetime.now().isoformat()
            logger.error(f"Erreur lors du scan SQLMap: {task.error}")
        
        # Stocker le résultat dans Redis
        result_data = {
            "task_id": task.task_id,
            "status": task.status,
            "result": task.result,
            "error": task.error,
            "url": task.url,
            "level": task.level,
            "risk": task.risk,
            "created_at": task.created_at,
            "completed_at": task.completed_at
        }
        
        # Sauvegarder dans un fichier
        save_to_file(task)
        
        redis_client.setex(
            f"sqlmap_result:{task.task_id}",
            3600,  # Expire dans 1 heure
            json.dumps(result_data)
        )
        
    except Exception as e:
        task.status = "failed"
        task.error = str(e)
        logger.error(f"Exception lors du scan SQLMap: {str(e)}")
        
        error_data = {
            "task_id": task.task_id,
            "status": "failed",
            "error": str(e),
            "url": task.url,
            "created_at": task.created_at,
            "completed_at": task.completed_at
        }
        
        # Sauvegarder dans un fichier
        save_to_file(task)
        
        redis_client.setex(
            f"sqlmap_result:{task.task_id}",
            3600,
            json.dumps(error_data)
        )

@app.get("/status/{task_id}")
async def get_task_status(task_id: str):
    # Vérifier d'abord dans Redis
    redis_result = redis_client.get(f"sqlmap_result:{task_id}")
    if redis_result:
        return json.loads(redis_result)
    
    # Vérifier dans la mémoire locale
    if task_id in tasks:
        task = tasks[task_id]
        return {
            "task_id": task.task_id,
            "status": task.status,
            "result": task.result,
            "error": task.error,
            "url": task.url,
            "level": task.level,
            "risk": task.risk,
            "created_at": task.created_at,
            "completed_at": task.completed_at
        }
    
    raise HTTPException(status_code=404, detail="Tâche non trouvée")

@app.get("/tasks")
async def list_tasks():
    return {
        "active_tasks": len(tasks),
        "tasks": [
            {
                "task_id": task.task_id,
                "status": task.status,
                "url": task.url,
                "level": task.level,
                "risk": task.risk,
                "created_at": task.created_at
            }
            for task in tasks.values()
        ]
    }

def save_to_file(task):
    """Sauvegarde le résultat dans un fichier JSON"""
    try:
        results_dir = "/app/results"
        os.makedirs(results_dir, exist_ok=True)
        
        filename = f"{task.task_id}_{task.url.replace('/', '_').replace(':', '_')}.json"
        filepath = os.path.join(results_dir, filename)
        
        data = {
            "task_id": task.task_id,
            "url": task.url,
            "data": task.data,
            "level": task.level,
            "risk": task.risk,
            "options": task.options,
            "status": task.status,
            "result": task.result,
            "error": task.error,
            "created_at": task.created_at,
            "completed_at": task.completed_at
        }
        
        with open(filepath, 'w', encoding='utf-8') as f:
            json.dump(data, f, indent=2, ensure_ascii=False)
            
        logger.info(f"Résultat sauvegardé dans {filepath}")
        
    except Exception as e:
        logger.error(f"Erreur lors de la sauvegarde: {str(e)}")

@app.get("/history")
async def get_history():
    """Récupère l'historique des scans"""
    try:
        results_dir = "/app/results"
        if not os.path.exists(results_dir):
            return {"history": []}
        
        history = []
        for filename in os.listdir(results_dir):
            if filename.endswith('.json'):
                filepath = os.path.join(results_dir, filename)
                try:
                    with open(filepath, 'r', encoding='utf-8') as f:
                        data = json.load(f)
                        history.append(data)
                except Exception as e:
                    logger.error(f"Erreur lecture {filename}: {str(e)}")
        
        # Trier par date de création (plus récent en premier)
        history.sort(key=lambda x: x.get('created_at', ''), reverse=True)
        
        return {"history": history}
        
    except Exception as e:
        logger.error(f"Erreur lors de la récupération de l'historique: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/history/{task_id}")
async def get_history_item(task_id: str):
    """Récupère un élément spécifique de l'historique"""
    try:
        results_dir = "/app/results"
        filename = f"{task_id}_*.json"
        
        import glob
        files = glob.glob(os.path.join(results_dir, filename))
        
        if not files:
            raise HTTPException(status_code=404, detail="Scan non trouvé dans l'historique")
        
        with open(files[0], 'r', encoding='utf-8') as f:
            data = json.load(f)
            
        return data
        
    except Exception as e:
        logger.error(f"Erreur lors de la récupération du scan: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8003) 