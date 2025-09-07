from fastapi import FastAPI, HTTPException, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
import httpx
import asyncio
import json
import redis
from typing import Dict, Any, List
import logging
from marshmallow import Schema, fields, ValidationError

# Configuration du logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

app = FastAPI(
    title="KubeSecureBox API Gateway",
    description="API Gateway pour les outils de Red Team",
    version="2.0.0"
)

# Configuration CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Configuration Redis
redis_client = redis.Redis(host='redis', port=6379, decode_responses=True)

# Schéma Marshmallow pour la validation
class ToolExecutionSchema(Schema):
    target = fields.Str(missing="", description="Cible à analyser")
    options = fields.Str(missing="", description="Options supplémentaires")
    service = fields.Str(missing="", description="Service (pour Hydra)")
    username = fields.Str(missing="admin", description="Nom d'utilisateur (pour Hydra)")
    password = fields.Str(missing="", description="Mot de passe (pour Hydra)")
    url = fields.Str(missing="", description="URL (pour SQLMap)")
    data = fields.Str(missing="", description="Données POST (pour SQLMap)")
    level = fields.Int(missing=1, description="Niveau de test (pour SQLMap)")
    risk = fields.Int(missing=1, description="Niveau de risque (pour SQLMap)")
    # Champs pour John the Ripper
    hash_file = fields.Str(missing="", description="Contenu du fichier de hash (pour John)")
    format = fields.Str(missing="", description="Format de hash (pour John)")
    wordlist = fields.Str(missing="", description="Fichier wordlist (pour John)")
    session = fields.Str(missing="", description="Nom de session (pour John)")
    # Champs pour Aircrack-ng
    interface = fields.Str(missing="", description="Interface WiFi (pour Aircrack)")
    # Champs pour GoBuster
    mode = fields.Str(missing="", description="Mode d'énumération (pour GoBuster)")
    extensions = fields.Str(missing="", description="Extensions à tester (pour GoBuster)")
    # Champs pour Nikto
    target = fields.Str(missing="", description="URL cible (pour Nikto)")
    port = fields.Int(missing=80, description="Port cible (pour Nikto)")
    ssl = fields.Bool(missing=False, description="Utiliser SSL (pour Nikto)")
    plugins = fields.Str(missing="", description="Plugins spécifiques (pour Nikto)")
    output_format = fields.Str(missing="txt", description="Format de sortie (pour Nikto)")
    timeout = fields.Int(missing=30, description="Timeout en secondes (pour Nikto)")
    user_agent = fields.Str(missing="", description="User-Agent personnalisé (pour Nikto)")
    cookies = fields.Str(missing="", description="Cookies (pour Nikto)")
    auth = fields.Str(missing="", description="Authentification (pour Nikto)")
    # Champs pour WPScan
    wp_username = fields.Str(missing="", description="Nom d'utilisateur WordPress (pour WPScan)")
    wp_password = fields.Str(missing="", description="Mot de passe WordPress (pour WPScan)")
    enumerate = fields.Str(missing="", description="Énumération (pour WPScan)")
    # Champs pour Enum4linux
    domain = fields.Str(missing="", description="Domaine (pour Enum4linux)")
    workgroup = fields.Str(missing="", description="Groupe de travail (pour Enum4linux)")
    checks = fields.Str(missing="", description="Vérifications à effectuer (pour Enum4linux)")
    # Champs pour CrackMapExec
    protocol = fields.Str(missing="smb", description="Protocole (pour CrackMapExec)")
    command = fields.Str(missing="", description="Commande à exécuter (pour CrackMapExec)")

# Configuration des services
SERVICES = {
    "nmap": "http://nmap-service:8001",
    "hydra": "http://hydra-service:8002", 
    "sqlmap": "http://sqlmap-service:8003",
    "john": "http://john-service:8004",
    "aircrack-ng": "http://aircrack-service:8005",
    "gobuster": "http://gobuster-service:8006",
    "nikto": "http://nikto-service:8007",
    "wpscan": "http://wpscan-service:8008",
    "enum4linux": "http://enum4linux-service:8009",
    "crackmapexec": "http://crackmapexec-service:8010"
}

# Gestionnaire de connexions WebSocket
class ConnectionManager:
    def __init__(self):
        self.active_connections: List[WebSocket] = []

    async def connect(self, websocket: WebSocket):
        await websocket.accept()
        self.active_connections.append(websocket)

    def disconnect(self, websocket: WebSocket):
        self.active_connections.remove(websocket)

    async def send_personal_message(self, message: str, websocket: WebSocket):
        await websocket.send_text(message)

    async def broadcast(self, message: str):
        for connection in self.active_connections:
            try:
                await connection.send_text(message)
            except:
                self.active_connections.remove(connection)

manager = ConnectionManager()

@app.get("/")
async def root():
    return {
        "message": "KubeSecureBox API Gateway",
        "version": "2.0.0",
        "status": "running"
    }

@app.get("/api/")
async def api_root():
    return {
        "message": "KubeSecureBox API",
        "version": "2.0.0",
        "endpoints": {
            "tools": "/api/tools",
            "health": "/api/system/health",
            "docs": "/docs"
        }
    }

@app.get("/api/tools")
async def get_available_tools():
    """Récupère la liste des outils disponibles"""
    tools = [
        {
            "id": "nmap",
            "name": "Nmap",
            "description": "Scan de ports et découverte réseau",
            "category": "Reconnaissance",
            "parameters": [
                {"name": "target", "type": "string", "required": True, "description": "Cible (IP ou domaine)"},
                {"name": "options", "type": "string", "required": False, "description": "Options Nmap", "default": "-sS"}
            ]
        },
        {
            "id": "hydra",
            "name": "Hydra",
            "description": "Attaques par force brute",
            "category": "Exploitation",
            "parameters": [
                {"name": "target", "type": "string", "required": True, "description": "Cible (IP ou domaine)"},
                {"name": "service", "type": "string", "required": True, "description": "Service (ssh, ftp, http, etc.)"},
                {"name": "user", "type": "string", "required": False, "description": "Utilisateur à tester"},
                {"name": "wordlist", "type": "string", "required": False, "description": "Fichier wordlist"}
            ]
        },
        {
            "id": "sqlmap",
            "name": "SQLMap",
            "description": "SQL injection detection and exploitation",
            "category": "Web",
            "parameters": [
                {"name": "url", "type": "string", "required": True, "description": "URL cible"},
                {"name": "options", "type": "string", "required": False, "description": "Options SQLMap"}
            ]
        },
        {
            "id": "john",
            "name": "John the Ripper",
            "description": "Crackage de mots de passe hashés",
            "category": "Exploitation",
            "parameters": [
                {"name": "hash_file", "type": "string", "required": True, "description": "Fichier contenant les hashes"},
                {"name": "wordlist", "type": "string", "required": False, "description": "Fichier wordlist"},
                {"name": "format", "type": "string", "required": False, "description": "Format de hash (MD5, SHA, etc.)"}
            ]
        },
        {
            "id": "aircrack-ng",
            "name": "Aircrack-ng",
            "description": "Audit de sécurité WiFi",
            "category": "Wireless",
            "parameters": [
                {"name": "command", "type": "string", "required": True, "description": "Commande (airodump, aireplay, aircrack, airmon)"},
                {"name": "interface", "type": "string", "required": False, "description": "Interface WiFi"},
                {"name": "target", "type": "string", "required": False, "description": "BSSID cible"},
                {"name": "wordlist", "type": "string", "required": False, "description": "Fichier wordlist pour crackage"}
            ]
        },
        {
            "id": "gobuster",
            "name": "GoBuster",
            "description": "Découverte de répertoires et sous-domaines",
            "category": "Web",
            "parameters": [
                {"name": "url", "type": "string", "required": True, "description": "URL cible"},
                {"name": "mode", "type": "string", "required": True, "description": "Mode (dir, dns, fuzz, s3, vhost)"},
                {"name": "wordlist", "type": "string", "required": False, "description": "Fichier wordlist"},
                {"name": "extensions", "type": "string", "required": False, "description": "Extensions à tester"}
            ]
        },
        {
            "id": "nikto",
            "name": "Nikto",
            "description": "Scan de vulnérabilités web",
            "category": "Web",
            "parameters": [
                {"name": "target", "type": "string", "required": True, "description": "Cible (IP ou domaine)"},
                {"name": "port", "type": "integer", "required": False, "description": "Port (défaut: 80)"},
                {"name": "ssl", "type": "boolean", "required": False, "description": "Utiliser SSL"},
                {"name": "plugins", "type": "string", "required": False, "description": "Plugins spécifiques"},
                {"name": "output_format", "type": "string", "required": False, "description": "Format de sortie (txt, csv, xml, json)"},
                {"name": "timeout", "type": "integer", "required": False, "description": "Timeout en secondes (défaut: 30)"},
                {"name": "user_agent", "type": "string", "required": False, "description": "User-Agent personnalisé"},
                {"name": "cookies", "type": "string", "required": False, "description": "Cookies"},
                {"name": "auth", "type": "string", "required": False, "description": "Authentification"}
            ]
        },
        {
            "id": "wpscan",
            "name": "WPScan",
            "description": "Scan de vulnérabilités WordPress",
            "category": "Web",
            "parameters": [
                {"name": "url", "type": "string", "required": True, "description": "URL WordPress"},
                {"name": "username", "type": "string", "required": False, "description": "Nom d'utilisateur"},
                {"name": "password", "type": "string", "required": False, "description": "Mot de passe"},
                {"name": "enumerate", "type": "string", "required": False, "description": "Énumération (u, p, t, tt, cb, dbe)"}
            ]
        },
        {
            "id": "enum4linux",
            "name": "Enum4linux",
            "description": "Énumération d'informations Windows/Samba",
            "category": "Reconnaissance",
            "parameters": [
                {"name": "target", "type": "string", "required": True, "description": "Cible (IP ou domaine)"},
                {"name": "username", "type": "string", "required": False, "description": "Nom d'utilisateur"},
                {"name": "password", "type": "string", "required": False, "description": "Mot de passe"},
                {"name": "domain", "type": "string", "required": False, "description": "Domaine Windows"}
            ]
        },
        {
            "id": "crackmapexec",
            "name": "CrackMapExec",
            "description": "Exploitation et post-exploitation",
            "category": "Exploitation",
            "parameters": [
                {"name": "target", "type": "string", "required": True, "description": "Cible (IP ou domaine)"},
                {"name": "protocol", "type": "string", "required": True, "description": "Protocole (smb, ssh, winrm, mssql, ldap)"},
                {"name": "username", "type": "string", "required": False, "description": "Nom d'utilisateur"},
                {"name": "password", "type": "string", "required": False, "description": "Mot de passe"},
                {"name": "command", "type": "string", "required": False, "description": "Commande à exécuter"}
            ]
        }
        #     "id": "enum4linux",
        #     "name": "enum4linux",
        #     "description": "Windows (SMB) info enumeration",
        #     "category": "Windows",
        #     "parameters": [
        #         {"name": "target", "type": "string", "required": True, "description": "Cible (IP ou domaine)"}
        #     ]
        # },
        # {
        #     "id": "crackmapexec",
        #     "name": "CrackMapExec",
        #     "description": "Windows network exploitation (SMB, etc.)",
        #     "category": "Windows",
        #     "parameters": [
        #         {"name": "target", "type": "string", "required": True, "description": "Cible (IP, CIDR, ou domaine)"}
        #     ]
        # }
    ]
    
    return {"tools": tools}

@app.post("/api/tools/{tool_name}/execute")
async def execute_tool(tool_name: str, params: Dict[str, Any]):
    """Exécute un outil spécifique"""
    if tool_name not in SERVICES:
        raise HTTPException(status_code=404, detail=f"Outil '{tool_name}' non trouvé")
    
    try:
        # Validation avec Marshmallow
        schema = ToolExecutionSchema()
        validated_params = schema.load(params)
        
        # Validation spécifique par outil
        if tool_name == "nmap" and not validated_params.get("target"):
            raise HTTPException(status_code=400, detail="Le champ 'target' est requis pour Nmap")
        elif tool_name == "hydra" and not validated_params.get("target"):
            raise HTTPException(status_code=400, detail="Le champ 'target' est requis pour Hydra")
        elif tool_name == "sqlmap" and not validated_params.get("url"):
            raise HTTPException(status_code=400, detail="Le champ 'url' est requis pour SQLMap")
        elif tool_name == "john" and not validated_params.get("hash_file"):
            raise HTTPException(status_code=400, detail="Le champ 'hash_file' est requis pour John the Ripper")
        elif tool_name == "nikto" and not validated_params.get("url"):
            raise HTTPException(status_code=400, detail="Le champ 'url' est requis pour Nikto")
        
        service_url = SERVICES[tool_name]
        
        # Préparer les paramètres selon l'outil
        if tool_name == "nmap":
            execution_params = {
                "target": validated_params["target"],
                "options": validated_params["options"]
            }
        elif tool_name == "hydra":
            execution_params = {
                "target": validated_params["target"],
                "service": validated_params["service"],
                "username": validated_params["username"],
                "password": validated_params.get("password", ""),
                "options": validated_params["options"]
            }
        elif tool_name == "sqlmap":
            execution_params = {
                "url": validated_params["url"],
                "data": validated_params["data"],
                "level": validated_params["level"],
                "risk": validated_params["risk"],
                "options": validated_params["options"]
            }
        elif tool_name == "john":
            execution_params = {
                "hash_file": validated_params["hash_file"],
                "wordlist": validated_params.get("wordlist"),
                "format": validated_params.get("format"),
                "session": validated_params.get("session")
            }
        elif tool_name == "nikto":
            execution_params = {
                "target": validated_params.get("url", ""),
                "port": validated_params.get("port", 80),
                "ssl": validated_params.get("ssl", False),
                "plugins": validated_params.get("plugins", ""),
                "output_format": validated_params.get("output_format", "txt"),
                "timeout": validated_params.get("timeout", 30),
                "user_agent": validated_params.get("user_agent", ""),
                "cookies": validated_params.get("cookies", ""),
                "auth": validated_params.get("auth", "")
            }
        else:
            execution_params = validated_params
        
        async with httpx.AsyncClient(timeout=300.0) as client:
            response = await client.post(f"{service_url}/execute", json=execution_params)
            
            if response.status_code == 200:
                result = response.json()
                task_id = result.get("task_id")
                
                if task_id:
                    # Stocker les informations de la tâche dans Redis
                    task_info = {
                        "tool": tool_name,
                        "params": validated_params,
                        "status": "started",
                        "service_url": service_url
                    }
                    redis_client.setex(f"task:{task_id}", 3600, json.dumps(task_info))
                
                return result
            else:
                raise HTTPException(
                    status_code=response.status_code,
                    detail=f"Erreur du service {tool_name}: {response.text}"
                )
                
    except ValidationError as e:
        raise HTTPException(status_code=400, detail=f"Données invalides: {e.messages}")
    except httpx.TimeoutException:
        raise HTTPException(status_code=408, detail="Timeout lors de l'exécution de l'outil")
    except httpx.ConnectError:
        raise HTTPException(status_code=503, detail=f"Service {tool_name} non disponible")
    except Exception as e:
        logger.error(f"Erreur lors de l'exécution de {tool_name}: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/api/tools/{tool_name}/status/{task_id}")
async def get_tool_status(tool_name: str, task_id: str):
    """Récupère le statut d'une tâche"""
    if tool_name not in SERVICES:
        raise HTTPException(status_code=404, detail=f"Outil '{tool_name}' non trouvé")
    
    service_url = SERVICES[tool_name]
    
    try:
        async with httpx.AsyncClient() as client:
            response = await client.get(f"{service_url}/status/{task_id}")
            
            if response.status_code == 200:
                return response.json()
            else:
                raise HTTPException(
                    status_code=response.status_code,
                    detail=f"Erreur lors de la récupération du statut: {response.text}"
                )
                
    except httpx.ConnectError:
        raise HTTPException(status_code=503, detail=f"Service {tool_name} non disponible")
    except Exception as e:
        logger.error(f"Erreur lors de la récupération du statut: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/api/system/health")
async def health_check():
    """Vérification de santé de tous les services"""
    health_status = {
        "gateway": "healthy",
        "services": {},
        "timestamp": asyncio.get_event_loop().time()
    }
    
    # Vérifier chaque service
    for service_name, service_url in SERVICES.items():
        try:
            async with httpx.AsyncClient(timeout=5.0) as client:
                response = await client.get(f"{service_url}/health")
                health_status["services"][service_name] = "healthy" if response.status_code == 200 else "unhealthy"
        except:
            health_status["services"][service_name] = "unavailable"
    
    return health_status

@app.get("/api/history")
async def get_global_history():
    """Récupère l'historique global de tous les outils"""
    try:
        all_history = []
        
        # Récupérer l'historique de chaque service
        for tool_id, service_url in SERVICES.items():
            try:
                async with httpx.AsyncClient() as client:
                    response = await client.get(f"{service_url}/history", timeout=10.0)
                    if response.status_code == 200:
                        data = response.json()
                        # Ajouter l'identifiant de l'outil à chaque élément
                        for item in data.get('history', []):
                            item['tool'] = tool_id
                        all_history.extend(data.get('history', []))
            except Exception as e:
                logger.error(f"Erreur lors de la récupération de l'historique pour {tool_id}: {str(e)}")
                continue
        
        # Trier par date de création (plus récent en premier)
        all_history.sort(key=lambda x: x.get('created_at', ''), reverse=True)
        
        return {"history": all_history}
        
    except Exception as e:
        logger.error(f"Erreur lors de la récupération de l'historique global: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))

@app.websocket("/ws/{client_id}")
async def websocket_endpoint(websocket: WebSocket, client_id: str):
    """Endpoint WebSocket pour les mises à jour en temps réel"""
    await manager.connect(websocket)
    try:
        while True:
            data = await websocket.receive_json()
            
            # Traiter les messages reçus
            if data.get("action") == "execute_tool":
                tool_name = data.get("tool")
                params = data.get("params", {})
                
                if tool_name in SERVICES:
                    # Lancer l'exécution de l'outil
                    result = await execute_tool(tool_name, params)
                    await manager.send_personal_message(
                        json.dumps({"type": "tool_started", "data": result}),
                        websocket
                    )
                    
                    # Polling pour les résultats
                    task_id = result.get("task_id")
                    if task_id:
                        await poll_tool_results(websocket, tool_name, task_id)
                else:
                    await manager.send_personal_message(
                        json.dumps({"type": "error", "message": f"Outil {tool_name} non trouvé"}),
                        websocket
                    )
                    
    except WebSocketDisconnect:
        manager.disconnect(websocket)

async def poll_tool_results(websocket: WebSocket, tool_name: str, task_id: str):
    """Polling pour récupérer les résultats d'un outil"""
    max_attempts = 150  # 5 minutes avec 2 secondes d'intervalle
    attempts = 0
    
    while attempts < max_attempts:
        try:
            status = await get_tool_status(tool_name, task_id)
            
            if status.get("status") == "completed":
                await manager.send_personal_message(
                    json.dumps({"type": "tool_completed", "data": status}),
                    websocket
                )
                break
            elif status.get("status") == "failed":
                await manager.send_personal_message(
                    json.dumps({"type": "tool_failed", "data": status}),
                    websocket
                )
                break
            else:
                await manager.send_personal_message(
                    json.dumps({"type": "tool_progress", "data": status}),
                    websocket
                )
                
        except Exception as e:
            logger.error(f"Erreur lors du polling: {str(e)}")
            break
            
        await asyncio.sleep(2)
        attempts += 1
    
    if attempts >= max_attempts:
        await manager.send_personal_message(
            json.dumps({"type": "tool_timeout", "task_id": task_id}),
            websocket
        )

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000) 