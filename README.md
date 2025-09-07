# 🔒 KubeSecureBox Docker - Plateforme d'Audit de Sécurité

[![Docker](https://img.shields.io/badge/Docker-Ready-blue?logo=docker)](https://www.docker.com/)
[![Security](https://img.shields.io/badge/Security-Red%20Team-red?logo=security)](https://github.com)
[![License](https://img.shields.io/badge/License-MIT-green.svg)](LICENSE)
[![Documentation](https://img.shields.io/badge/Docs-GitBook-blue?logo=gitbook)](https://alexiss-organization-12.gitbook.io/kubesecurebox/)

## 📋 Description

**KubeSecureBox Docker** est la version conteneurisée de la plateforme KubeSecureBox, conçue pour fournir un environnement d'audit de sécurité complet basé sur Docker. Cette version s'intègre parfaitement dans l'écosystème [KubeSecureBox](https://alexiss-organization-12.gitbook.io/kubesecurebox/) qui comprend un cluster Kubernetes (k3s) sur Raspberry Pi pour un environnement DevSecOps complet.

### 🎯 **Positionnement dans l'écosystème KubeSecureBox**

Cette version Docker sert de **composant modulaire** pour :
- **Développement local** et tests rapides
- **Déploiement standalone** sur serveurs dédiés
- **Intégration** dans des environnements Kubernetes via Helm charts
- **Base de conteneurs** pour le cluster Raspberry Pi KubeSecureBox

## 🛠️ Outils de Sécurité Intégrés

### 🔍 **Reconnaissance & Énumération**
- **Nmap** - Scanner de ports et services réseau avancé
- **Enum4linux** - Énumération d'informations Windows/Samba/LDAP
- **Gobuster** - Découverte de répertoires, sous-domaines et services web

### 💥 **Exploitation & Force Brute**
- **Hydra** - Attaques par force brute multi-protocoles (SSH, FTP, HTTP, etc.)
- **John the Ripper** - Crackage de mots de passe hashés avec dictionnaires
- **CrackMapExec** - Exploitation et post-exploitation Active Directory

### 🌐 **Web Application Security**
- **SQLMap** - Détection et exploitation d'injections SQL automatisées
- **Nikto** - Scanner de vulnérabilités web et serveurs
- **WPScan** - Scanner spécialisé pour les vulnérabilités WordPress

### 📡 **Wireless Security**
- **Aircrack-ng** - Audit de sécurité WiFi, crackage WEP/WPA/WPA2

## 🏗️ Architecture et Intégration

### **Relation avec le cluster KubeSecureBox**

```
┌─────────────────────────────────────────────────────────────┐
│                    Écosystème KubeSecureBox                 │
├─────────────────────────────────────────────────────────────┤
│  🍓 Cluster Raspberry Pi (k3s)                             │
│  ├── 🔒 KubeSecureBox Docker (ce projet)                   │
├─────────────────────────────────────────────────────────────┤
│  🐳 Déploiement Docker Standalone                          │
│  └── 🔒 KubeSecureBox Docker (ce projet)                   │
└─────────────────────────────────────────────────────────────┘
```

### **Stack Technique**

- **Frontend** : React avec interface moderne et responsive
- **Backend** : FastAPI avec WebSocket pour les mises à jour temps réel
- **Proxy** : Nginx avec support des variables d'environnement
- **Base de données** : PostgreSQL + Redis pour la persistance
- **VPN** : Intégration ProtonVPN pour l'anonymat des scans
- **Sécurité** : HashiCorp Vault pour la gestion des secrets

## 🚀 Installation et Configuration

### 📋 Prérequis

- **Docker** (version 20.10+)
- **Docker Compose** (version 2.0+)
- **Git**
- **HashiCorp Vault** (optionnel, pour la production)

### ⚙️ Configuration Rapide

1. **Cloner le repository**
```bash
git clone https://github.com/votre-username/kubesecurebox_docker.git
cd kubesecurebox_docker
```

2. **Configuration des variables d'environnement**
```bash
cp env.template .env
```

3. **Éditer le fichier `.env`**
```bash
nano .env
```

**Variables essentielles :**
```env
# Base de données PostgreSQL
POSTGRES_PASSWORD=VotreMotDePasseFort123!
POSTGRES_USER=kubesecurebox
POSTGRES_DB=kubesecurebox

# Configuration VPN ProtonVPN (pour l'anonymat)
PROTONVPN_USER=votre_username_protonvpn
PROTONVPN_PASS=votre_password_protonvpn

# Configuration Nginx
NGINX_SERVER_NAME=localhost
```

4. **Configurer le VPN (optionnel)**
Si vous souhaitez utiliser un VPN pour anonymiser vos scans :
```bash
# Copier votre fichier de configuration VPN
cp votre_fichier_vpn.ovpn services/vpn-service
```

5. **Démarrer la plateforme**
```bash
docker-compose up -d
```

### 🔐 Configuration Avancée avec HashiCorp Vault

Pour un déploiement en production ou l'intégration avec votre cluster KubeSecureBox :

#### **1. Configuration Vault (Cluster KubeSecureBox)**

```bash
# Sur votre cluster Raspberry Pi
export VAULT_ADDR='http://vault.kubesecurebox.local:8200'
vault auth -method=userpass username=docker-user

# Stocker les secrets pour KubeSecureBox Docker
vault kv put secret/kubesecurebox/postgres \
  password="VotreMotDePasseFort123!" \
  user="kubesecurebox" \
  database="kubesecurebox"

vault kv put secret/kubesecurebox/protonvpn \
  username="votre_username_protonvpn" \
  password="votre_password_protonvpn"
```

#### **2. Déploiement avec Vault**

```bash
# Utiliser le script de build avec Vault
./build-and-push.sh
```

Le script `build-and-push.sh` :
- Se connecte automatiquement à votre Vault cluster
- Récupère les secrets de manière sécurisée
- Construit et pousse les images Docker
- Nettoie les variables d'environnement temporaires

### 🔐 Configuration VPN

**Important** : Le fichier `protonvpn.ovpn` n'est pas inclus dans le repository pour des raisons de sécurité. Vous devez fournir votre propre fichier de configuration VPN.

#### **Étapes pour configurer le VPN :**

1. **Télécharger votre configuration VPN**
   - Connectez-vous à votre fournisseur VPN (ProtonVPN, NordVPN, etc.)
   - Téléchargez votre fichier de configuration `.ovpn`

2. **Placer le fichier dans le projet**
   ```bash
   # Copier votre fichier VPN
   cp votre_fichier_vpn.ovpn services/vpn-service
   ```

3. **Vérifier la configuration**
   ```bash
   # Vérifier que le fichier est bien placé
   ls -la services/vpn-service/protonvpn.ovpn
   ```

#### **Note de sécurité :**
- Le fichier `.ovpn` contient des certificats et clés sensibles
- Il est automatiquement exclu du Git via `.gitignore`
- Ne partagez jamais ce fichier publiquement

## 🌐 Accès et Interface

### **URLs d'accès :**
- **Interface Web** : http://localhost
- **API Gateway** : http://localhost:8000
- **Documentation API** : http://localhost/docs
- **Monitoring VPN** : http://localhost:8080

### **Interface Utilisateur :**
- 🎨 **Design moderne** et responsive
- 📱 **Compatible mobile** et tablette
- 🔄 **Mises à jour en temps réel** via WebSocket
- 📊 **Historique des scans** avec recherche
- 🛡️ **Statut VPN** en temps réel

## 📁 Architecture du Projet

```
kubesecurebox_docker/
├── 📁 api-gateway/              # Passerelle API FastAPI
│   ├── app.py                   # Application principale avec WebSocket
│   ├── requirements.txt         # Dépendances Python
│   └── Dockerfile              # Image API Gateway sécurisée
├── 📁 frontend/                 # Interface React moderne
│   ├── src/                    # Code source React
│   │   ├── components/         # Composants d'outils de sécurité
│   │   └── App.js             # Application principale
│   ├── package.json           # Dépendances Node.js
│   └── Dockerfile            # Image Frontend optimisée
├── 📁 nginx/                   # Reverse Proxy avec variables
│   ├── nginx.conf             # Configuration Nginx dynamique
│   └── Dockerfile            # Image Nginx avec envsubst
├── 📁 services/               # Microservices d'outils de sécurité
│   ├── nmap-service/         # Service Nmap (reconnaissance)
│   ├── hydra-service/        # Service Hydra (force brute)
│   ├── sqlmap-service/       # Service SQLMap (injection SQL)
│   ├── john-service/         # Service John the Ripper (crackage)
│   ├── aircrack-service/     # Service Aircrack-ng (WiFi)
│   ├── gobuster-service/     # Service GoBuster (web fuzzing)
│   ├── nikto-service/        # Service Nikto (vulnérabilités web)
│   ├── wpscan-service/       # Service WPScan (WordPress)
│   ├── enum4linux-service/   # Service Enum4linux (SMB/LDAP)
│   ├── crackmapexec-service/ # Service CrackMapExec (AD)
│   └── vpn-service/          # Service VPN (fichier .ovpn requis)
├── 📁 shared/                 # Fichiers partagés entre services
├── docker-compose.yml        # Orchestration Docker complète
├── build-and-push.sh         # Script de déploiement avec Vault
├── env.template              # Template de configuration sécurisé
├── .gitignore               # Protection des secrets et données
└── README.md               # Documentation complète
```

## 🔧 Utilisation

### **1. Interface Web**
1. Accédez à http://localhost
2. Sélectionnez un outil de sécurité dans la grille
3. Configurez les paramètres selon votre audit
4. Lancez l'audit et suivez les résultats en temps réel
5. Consultez l'historique des scans précédents

## 🛡️ Fonctionnalités de Sécurité

### **🔒 Sécurité des Conteneurs**
- **Isolation complète** - Chaque outil fonctionne dans son propre environnement
- **Utilisateurs non-root** - Exécution avec privilèges minimaux
- **Images sécurisées** - Basées sur Alpine Linux et images officielles
- **Scan de vulnérabilités** - Images régulièrement mises à jour

### **🌐 Protection VPN et Anonymat**
- **VPN optionnel** - Tous les scans peuvent passer par votre VPN configuré
- **Monitoring en temps réel** - Surveillance de l'état de connexion
- **Routage sécurisé** - Isolation du trafic d'audit
- **Anonymat garanti** - IP publique masquée pour les scans
- **Configuration personnalisée** - Utilisez votre propre fichier `.ovpn`

### **🔐 Gestion des Secrets**
- **Variables d'environnement** - Configuration sécurisée
- **Support Vault** - Intégration HashiCorp Vault pour la production
- **Nettoyage automatique** - Suppression des secrets temporaires
- **Chiffrement** - Secrets chiffrés en transit et au repos

### **📊 Audit et Conformité**
- **Logs centralisés** - Traçabilité complète des actions
- **Historique sécurisé** - Stockage des résultats dans Redis
- **API sécurisée** - Validation des entrées et gestion d'erreurs
- **Conformité** - Respect des bonnes pratiques de sécurité

## 📊 Monitoring et Observabilité

### **Métriques Disponibles :**
- ✅ **Statut des services** - Santé de tous les microservices
- 🔄 **Tâches actives** - Suivi des scans en cours
- 📈 **Performance** - Temps d'exécution et ressources
- 🛡️ **Statut VPN** - Connexion et IP publique
- 📊 **Historique** - Statistiques des audits précédents

### **Endpoints de Monitoring :**
```bash
# Santé globale du système
curl http://localhost/health

# Statut VPN détaillé
curl http://localhost/api/vpn/status

# Historique des scans
curl http://localhost/api/history

# Métriques des services
curl http://localhost/api/system/health
```
## 🔧 Maintenance et Mise à Jour

### **Mise à jour des outils de sécurité**
```bash
# Reconstruire les images avec les dernières versions
docker-compose build --no-cache
docker-compose up -d

# Mise à jour spécifique d'un outil
docker-compose build nmap-service
docker-compose up -d nmap-service
```

### **Nettoyage et optimisation**
```bash
# Nettoyer les images inutilisées
docker system prune -a

# Nettoyer les volumes
docker volume prune

# Vérifier l'espace disque
docker system df
```
## 📚 Documentation Complète

Pour une documentation complète de l'écosystème KubeSecureBox :
- 📖 **[Documentation GitBook](https://alexiss-organization-12.gitbook.io/kubesecurebox/)** - Vue d'ensemble complète
- 🍓 **Cluster Kubernetes** - Architecture et déploiement
- 🔄 **GitOps** - Workflow ArgoCD et automatisation
- 📊 **Monitoring** - Prometheus, Grafana, Loki
- 🔔 **Alerting** - Notifications email, Discord, SMS

## 📄 Licence

Ce projet est sous licence **MIT**. Voir le fichier [LICENSE](LICENSE) pour plus de détails.

## ⚠️ Avertissement Légal

**IMPORTANT** : Ce projet est destiné uniquement à des fins éducatives et d'audit de sécurité autorisé.

### **Utilisation Responsable :**
- ✅ **Audit autorisé** - Utilisez uniquement sur vos propres systèmes
- ✅ **Formation** - Outil d'apprentissage pour la cybersécurité
- ✅ **Recherche** - Tests de vulnérabilités en environnement contrôlé
- ✅ **Lab personnel** - Environnement d'expérimentation sécurisé

### **Interdictions :**
- ❌ **Attaques non autorisées** - Interdit sur des systèmes tiers
- ❌ **Activités malveillantes** - Usage à des fins criminelles
- ❌ **Violation de la vie privée** - Respect des lois locales
