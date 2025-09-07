FROM kalilinux/kali-rolling

# Installation des dépendances système
RUN apt-get update && apt-get install -y \
    python3 \
    python3-pip \
    python3-venv \
    python3-dev \
    build-essential \
    nmap \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /app

# Créer un environnement virtuel Python
RUN python3 -m venv /opt/venv
ENV PATH="/opt/venv/bin:$PATH"

# Mettre à jour pip et installer wheel
RUN pip install --upgrade pip setuptools wheel

# Copier les requirements et installer les dépendances Python
COPY requirements.txt .
RUN pip install --no-cache-dir --prefer-binary -r requirements.txt

# Copier le code du service
COPY . .

# Créer les répertoires nécessaires
RUN mkdir -p /app/results

# Créer un utilisateur non-root (commenté pour Nmap)
# RUN useradd -m -u 1000 kubesecurebox && \
#     chown -R kubesecurebox:kubesecurebox /app

# USER kubesecurebox

EXPOSE 8001

CMD ["python", "-m", "uvicorn", "service:app", "--host", "0.0.0.0", "--port", "8001"] 