#!/bin/sh

echo "🔒 Démarrage du service VPN KubeSecureBox..."

# Démarrer le monitoring VPN
echo "📊 Démarrage du monitoring VPN..."
python3 /app/vpn-monitor.py &

# Attendre que le monitoring soit prêt
sleep 2

# Configurer et démarrer OpenVPN
echo "🌐 Configuration d'OpenVPN..."
/app/vpn-config.sh

# Garder le conteneur en vie
tail -f /dev/null