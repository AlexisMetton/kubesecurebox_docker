FROM python:3.9-slim

# Installation des dépendances système
RUN apt-get update && apt-get install -y \
    git \
    perl \
    libnet-ssleay-perl \
    libwhisker2-perl \
    && rm -rf /var/lib/apt/lists/*

# Installation de Nikto depuis GitHub
RUN git clone https://github.com/sullo/nikto.git /opt/nikto && \
    ln -s /opt/nikto/program/nikto.pl /usr/local/bin/nikto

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
EXPOSE 8007

# Commande de démarrage
CMD ["python", "service.py"] 