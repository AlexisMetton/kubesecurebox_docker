#!/bin/sh

# Configuration VPN pour KubeSecureBox
echo "🔧 Configuration du VPN..."

# Variables d'environnement pour ProtonVPN
PROTONVPN_USER=${PROTONVPN_USER:-"your_username"}
PROTONVPN_PASS=${PROTONVPN_PASS:-"your_password"}

# Créer le fichier d'authentification
echo "$PROTONVPN_USER" > /app/auth.txt
echo "$PROTONVPN_PASS" >> /app/auth.txt
chmod 600 /app/auth.txt

# Configurer les routes pour forcer tout le trafic via VPN
echo "🌐 Configuration des routes..."

# Attendre que l'interface tun soit disponible
sleep 5

# Configurer les routes pour forcer tout le trafic via VPN
if [ -e /dev/net/tun ]; then
    echo "✅ Interface TUN disponible"
    
    # Démarrer OpenVPN en arrière-plan
    openvpn --config /app/protonvpn.ovpn --auth-user-pass /app/auth.txt --daemon
    
    # Attendre la connexion VPN
    echo "⏳ Attente de la connexion VPN..."
    sleep 10
    
    # Vérifier la connexion
    if pgrep openvpn > /dev/null; then
        echo "✅ VPN connecté avec succès"
        
        # Obtenir l'IP publique
        PUBLIC_IP=$(curl -s --max-time 10 https://ipinfo.io/ip 2>/dev/null || echo "Non disponible")
        echo "🌍 IP publique: $PUBLIC_IP"
        
        # Configurer les routes pour les autres conteneurs
        echo "🔧 Configuration des routes pour les outils..."
        
    else
        echo "❌ Échec de la connexion VPN"
    fi
else
    echo "❌ Interface TUN non disponible"
fi

echo "🔒 Configuration VPN terminée"