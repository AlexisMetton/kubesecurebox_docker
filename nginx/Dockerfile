FROM nginx:alpine

# Copier la configuration
COPY nginx.conf /etc/nginx/templates/nginx.conf.template

# Exposer le port HTTP
EXPOSE 80

# Démarrage de Nginx avec traitement des variables d'environnement
CMD ["/bin/sh", "-c", "envsubst '${NGINX_SERVER_NAME}' < /etc/nginx/templates/nginx.conf.template > /etc/nginx/nginx.conf && nginx -g 'daemon off;'"] 