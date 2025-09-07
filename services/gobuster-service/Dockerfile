FROM golang:1.25-alpine AS builder

# Installation de GoBuster
RUN go install github.com/OJ/gobuster/v3@latest

# Image finale
FROM python:3.9-slim

# Installation des dépendances système
RUN apt-get update && apt-get install -y \
    ca-certificates \
    && rm -rf /var/lib/apt/lists/*

# Copie de GoBuster depuis l'image de build
COPY --from=builder /go/bin/gobuster /usr/local/bin/gobuster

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
EXPOSE 8006

# Commande de démarrage
CMD ["python", "service.py"] 