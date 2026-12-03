
# Étape 1 : installer les dépendances nécessaires
FROM node:22-alpine AS dependencies

WORKDIR /app

COPY package*.json ./

RUN npm ci --omit=dev


# Étape 2 : construire l'image finale
FROM node:22-alpine AS production

WORKDIR /app

ENV NODE_ENV=production

# Copier les dépendances installées
COPY --from=dependencies /app/node_modules ./node_modules

# Copier le code source du backend
COPY --chown=node:node . .

# Utiliser un utilisateur non-root pour plus de sécurité
USER node

# Port utilisé par notre serveur Express
EXPOSE 5000

# Démarrer le backend
CMD ["npm", "start"]
