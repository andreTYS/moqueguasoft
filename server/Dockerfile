# Imagen de producción para Moquegua Soft (sitio + mini ERP/CMS)
FROM node:20-bookworm-slim

WORKDIR /app

# Dependencias primero (mejor cache de capas)
COPY package.json package-lock.json ./
RUN npm ci --omit=dev

COPY . .

# Directorios de datos persistentes (se montan como volúmenes en docker-compose)
RUN mkdir -p data public/uploads data/sessions \
    && chown -R node:node /app

USER node
ENV NODE_ENV=production
EXPOSE 3000

CMD ["node", "src/app.js"]
