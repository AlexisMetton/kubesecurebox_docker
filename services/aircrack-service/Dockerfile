FROM python:3.9-slim

# Installation des dépendances système
RUN apt-get update && apt-get install -y \
    aircrack-ng \
    wireless-tools \
    iw \
    wpasupplicant \
    && rm -rf /var/lib/apt/lists/*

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
EXPOSE 8005

# Commande de démarrage
CMD ["python", "service.py"] 