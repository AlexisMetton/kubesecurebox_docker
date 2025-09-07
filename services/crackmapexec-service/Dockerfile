FROM python:3.9-slim

# Installation des dépendances système
RUN apt-get update && apt-get install -y \
    git \
    build-essential \
    libssl-dev \
    libffi-dev \
    python3-dev \
    curl \
    && rm -rf /var/lib/apt/lists/*

# Installation de Rust (nécessaire pour aardwolf)
RUN curl --proto '=https' --tlsv1.2 -sSf https://sh.rustup.rs | sh -s -- -y
ENV PATH="/root/.cargo/bin:${PATH}"

# Installation de CrackMapExec depuis GitHub
RUN git clone https://github.com/Porchetta-Industries/CrackMapExec.git /opt/crackmapexec && \
    cd /opt/crackmapexec && \
    pip install -e .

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
EXPOSE 8010

# Commande de démarrage
CMD ["python", "service.py"] 