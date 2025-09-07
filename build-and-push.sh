#!/bin/bash

if [ -z "$VAULT_DOCKER_PASSWORD" ]; then
   echo -n "Mot de passe Vault pour docker-user: "
   read -s VAULT_DOCKER_PASSWORD
   echo
fi

# Récupération des secrets depuis Vault
vault login -method=userpass username=docker-user password="$VAULT_DOCKER_PASSWORD"
export POSTGRES_PASSWORD=$(vault kv get -field=password secret/docker/postgres)
export PROTONVPN_USER=$(vault kv get -field=username secret/docker/protonvpn)
export PROTONVPN_PASS=$(vault kv get -field=password secret/docker/protonvpn)
export POSTGRES_USER=$(vault kv get -field=user secret/docker/postgres)
export POSTGRES_DATABASE=$(vault kv get -field=database secret/docker/postgres)
export REGISTRY_URL=$(vault kv get -field=registry_url secret/docker/registry)
export NGINX_SERVER_NAME=$(vault kv get -field=nginx_server_name secret/docker/nginx)

# Build avec le .env temporaire
cat > .env.build << EOF
POSTGRES_PASSWORD=${POSTGRES_PASSWORD}
PROTONVPN_USER=${PROTONVPN_USER}
PROTONVPN_PASS=${PROTONVPN_PASS}
POSTGRES_DB=${POSTGRES_DATABASE}
POSTGRES_USER=${POSTGRES_USER}
REDIS_URL=redis://redis:6379
DATABASE_URL=postgresql://${POSTGRES_USER}:${POSTGRES_PASSWORD}@postgres:5432/${POSTGRES_DATABASE}
NGINX_SERVER_NAME=${NGINX_SERVER_NAME}
EOF

# Build
docker-compose --env-file .env.build build

# Tag et push pour chaque service
docker tag red-team-audit-aircrack-service:latest ${REGISTRY_URL}/kubesecurebox/aircrack-service:latest
docker push ${REGISTRY_URL}/kubesecurebox/aircrack-service:latest

docker tag red-team-audit-api-gateway:latest ${REGISTRY_URL}/kubesecurebox/api-gateway:latest
docker push ${REGISTRY_URL}/kubesecurebox/api-gateway:latest

docker tag red-team-audit-crackmapexec-service:latest ${REGISTRY_URL}/kubesecurebox/crackmapexec-service:latest
docker push ${REGISTRY_URL}/kubesecurebox/crackmapexec-service:latest

docker tag red-team-audit-enum4linux-service:latest ${REGISTRY_URL}/kubesecurebox/enum4linux-service:latest
docker push ${REGISTRY_URL}/kubesecurebox/enum4linux-service:latest

docker tag red-team-audit-frontend:latest ${REGISTRY_URL}/kubesecurebox/frontend:latest
docker push ${REGISTRY_URL}/kubesecurebox/frontend:latest

docker tag red-team-audit-gobuster-service:latest ${REGISTRY_URL}/kubesecurebox/gobuster-service:latest
docker push ${REGISTRY_URL}/kubesecurebox/gobuster-service:latest

docker tag red-team-audit-hydra-service:latest ${REGISTRY_URL}/kubesecurebox/hydra-service:latest
docker push ${REGISTRY_URL}/kubesecurebox/hydra-service:latest

docker tag red-team-audit-john-service:latest ${REGISTRY_URL}/kubesecurebox/john-service:latest
docker push ${REGISTRY_URL}/kubesecurebox/john-service:latest

docker tag red-team-audit-nginx:latest ${REGISTRY_URL}/kubesecurebox/nginx:latest
docker push ${REGISTRY_URL}/kubesecurebox/nginx:latest

docker tag red-team-audit-nikto-service:latest ${REGISTRY_URL}/kubesecurebox/nikto-service:latest
docker push ${REGISTRY_URL}/kubesecurebox/nikto-service:latest

docker tag red-team-audit-nmap-service:latest ${REGISTRY_URL}/kubesecurebox/nmap-service:latest
docker push ${REGISTRY_URL}/kubesecurebox/nmap-service:latest

docker tag red-team-audit-sqlmap-service:latest ${REGISTRY_URL}/kubesecurebox/sqlmap-service:latest
docker push ${REGISTRY_URL}/kubesecurebox/sqlmap-service:latest

docker tag red-team-audit-vpn-service:latest ${REGISTRY_URL}/kubesecurebox/vpn-service:latest
docker push ${REGISTRY_URL}/kubesecurebox/vpn-service:latest

docker tag red-team-audit-wpscan-service:latest ${REGISTRY_URL}/kubesecurebox/wpscan-service:latest
docker push ${REGISTRY_URL}/kubesecurebox/wpscan-service:latest

docker rmi kubesecurebox-nginx:latest
docker rmi kubesecurebox-frontend:latest
docker rmi kubesecurebox-crackmapexec-service:latest
docker rmi kubesecurebox-hydra-service:latest
docker rmi kubesecurebox-wpscan-service:latest
docker rmi kubesecurebox-enum4linux-service:latest
docker rmi kubesecurebox-nmap-service:latest
docker rmi kubesecurebox-gobuster-service:latest
docker rmi kubesecurebox-sqlmap-service:latest
docker rmi kubesecurebox-api-gateway:latest
docker rmi kubesecurebox-nikto-service:latest
docker rmi kubesecurebox-aircrack-service:latest
docker rmi kubesecurebox-john-service:latest
docker rmi kubesecurebox-vpn-service:latest

# Nettoyer
rm .env.build
unset POSTGRES_PASSWORD PROTONVPN_USER PROTONVPN_PASS POSTGRES_DATABASE POSTGRES_USER VAULT_DOCKER_PASSWORD REGISTRY_URL NGINX_SERVER_NAME
rm ~/.vault-token
