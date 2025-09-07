FROM python:3.9-slim

# Installation des dépendances système et wordlists
RUN apt-get update && apt-get install -y \
    john \
    john-data \
    wget \
    unzip \
    curl \
    && rm -rf /var/lib/apt/lists/*

# Création du répertoire de travail
WORKDIR /app

# Création du répertoire wordlists
RUN mkdir -p /usr/share/wordlists

# Téléchargement et installation des wordlists pour bruteforce
#RUN cd /usr/share/wordlists && \
    # RockYou complet (si vous voulez la version complète)
    # wget -q https://github.com/brannondorsey/naive-hashcat/releases/download/data/rockyou.txt.gz && \
    # gunzip rockyou.txt.gz && \
    # Création d'une version moyenne (500k mots pour bruteforce)
    # head -n 500000 rockyou.txt > rockyou-500k.txt && \
    # rm rockyou.txt && \
    # mv rockyou-500k.txt rockyou.txt && \
    # FastTrack
    # wget -q https://raw.githubusercontent.com/drtychai/wordlists/master/fasttrack.txt && \
    # SecLists (wordlists de sécurité)
    # wget -q https://raw.githubusercontent.com/danielmiessler/SecLists/master/Passwords/Common-Credentials/10-million-password-list-top-1000000.txt -O seclists-1m.txt && \
    # Création d'une wordlist pour bruteforce intensif
    # echo -e "password\n123456\nadmin\nroot\nuser\n123\n1234\n12345\n123456\npassword123\nadmin123\nroot123\nuser123\n123123\n123456789\nqwerty\nabc123\npassword1\nadmin1\nroot1\nsecret\nletmein\nwelcome\nlogin\npass\npass123\n123123\n123456789\nqwerty\nabc123\npassword1\nadmin1\nroot1\nsecret\nletmein\nwelcome\nlogin\npass\npass123\ntest\nadmin123\npassword123\n123456789\nqwerty123\nabc123\npassword1\nadmin1\nroot1\nsecret\nletmein\nwelcome\nlogin\npass\npass123\n123123\n123456789\nqwerty\nabc123\npassword1\nadmin1\nroot1\nsecret\nletmein\nwelcome\nlogin\npass\npass123\npassword\n123456\nadmin\nroot\nuser\n123\n1234\n12345\n123456\npassword123\nadmin123\nroot123\nuser123\n123123\n123456789\nqwerty\nabc123\npassword1\nadmin1\nroot1\nsecret\nletmein\nwelcome\nlogin\npass\npass123\n123123\n123456789\nqwerty\nabc123\npassword1\nadmin1\nroot1\nsecret\nletmein\nwelcome\nlogin\npass\npass123" | sort -u > bruteforce.txt && \
    # Création d'une wordlist pour tests rapides
    # echo -e "test\npassword\nadmin\n123456\nroot\nuser\n123\n1234\n12345\n123456\npassword123\nadmin123\nroot123\nuser123\n123123\n123456789\nqwerty\nabc123\npassword1\nadmin1\nroot1\nsecret\nletmein\nwelcome\nlogin\npass\npass123" | sort -u > test.txt && \
    # Création d'une wordlist commune
    # echo -e "password\n123456\nadmin\nroot\nuser\n123\n1234\n12345\n123456\npassword123\nadmin123\nroot123\nuser123\n123123\n123456789\nqwerty\nabc123\npassword1\nadmin1\nroot1" | sort -u > common.txt

# Copie des fichiers Python
COPY requirements.txt .
COPY service.py .

# Installation des dépendances Python
RUN pip install --no-cache-dir -r requirements.txt

# Création du répertoire pour les résultats
RUN mkdir -p /app/results

# Exposition du port
EXPOSE 8004

# Commande de démarrage
CMD ["python", "service.py"] 