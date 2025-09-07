FROM alpine:latest

# Installation des dépendances
RUN apk add --no-cache \
    openvpn \
    curl \
    jq \
    iptables \
    iproute2 \
    net-tools \
    python3 \
    py3-pip \
    py3-flask \
    py3-requests \
    openresolv

# Création du répertoire de travail
WORKDIR /app

# Copie des fichiers de configuration
COPY vpn-config.sh /app/
COPY vpn-monitor.py /app/
COPY protonvpn.ovpn /app/

# Rendre les scripts exécutables
RUN chmod +x /app/vpn-config.sh
RUN chmod +x /app/vpn-monitor.py

# Script de démarrage
COPY start-vpn.sh /app/
RUN chmod +x /app/start-vpn.sh

EXPOSE 8080

CMD ["/app/start-vpn.sh"]