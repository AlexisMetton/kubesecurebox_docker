FROM ruby:3.2-slim

# Installation des dépendances système en une seule couche
RUN apt-get update && apt-get install -y \
    build-essential \
    git \
    curl \
    python3 \
    python3-pip \
    python3-venv \
    python3-dev \
    && rm -rf /var/lib/apt/lists/* \
    && apt-get clean

# Installation de WPScan
RUN gem install wpscan

# Création du répertoire de travail
WORKDIR /app

# Création d'un environnement virtuel Python
RUN python3 -m venv /app/venv
ENV PATH="/app/venv/bin:$PATH"

# Mise à jour de pip dans l'environnement virtuel
RUN . /app/venv/bin/activate && pip install --upgrade pip

# Copie des fichiers Python
COPY requirements.txt .
COPY service.py .

# Installation des dépendances Python avec timeout
RUN . /app/venv/bin/activate && \
    pip install --no-cache-dir --timeout 300 -r requirements.txt

# Création du répertoire pour les résultats
RUN mkdir -p /app/results

# Exposition du port
EXPOSE 8008

# Commande de démarrage
CMD ["python", "service.py"] 