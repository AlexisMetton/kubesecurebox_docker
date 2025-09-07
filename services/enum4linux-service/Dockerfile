FROM python:3.9-slim

# Installation des dépendances système
RUN apt-get update && apt-get install -y \
    git \
    perl \
    samba \
    smbclient \
    nmap \
    && rm -rf /var/lib/apt/lists/*

# Installation d'enum4linux depuis GitHub
RUN git clone https://github.com/CiscoCXSecurity/enum4linux.git /opt/enum4linux && \
    ln -s /opt/enum4linux/enum4linux.pl /usr/local/bin/enum4linux

# Création du répertoire de travail
WORKDIR /app

# Copie des fichiers Python
COPY requirements.txt .
COPY service.py .

# Installation des dépendances Python
RUN pip install --no-cache-dir -r requirements.txt

# Création du répertoire pour les résultats
RUN mkdir -p /app/results

# Exposition du port
EXPOSE 8009

# Commande de démarrage
CMD ["python", "service.py"] 