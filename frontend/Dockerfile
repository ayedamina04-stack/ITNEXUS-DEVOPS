
# Stage 1 : Build
FROM node:22-alpine AS build

WORKDIR /app

ARG VITE_API_URL=http://localhost:5002
ENV VITE_API_URL=$VITE_API_URL

# Copier les fichiers de dépendances
COPY package*.json ./

# Installer les dépendances
RUN npm ci

# Copier le code source
COPY . .

# Construire l'application React
RUN npm run build


# Stage 2 : Production avec Nginx
FROM nginx:alpine

# Copier les fichiers générés par Vite
COPY --from=build /app/dist /usr/share/nginx/html

# Configuration Nginx
COPY nginx.conf /etc/nginx/conf.d/default.conf

# Exposer le port 80
EXPOSE 80

CMD ["nginx", "-g", "daemon off;"]
