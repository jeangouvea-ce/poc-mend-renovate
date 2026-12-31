# Depois de criar o projeto, prenda a imagem pelo digest (docs/DEPLOYMENT.md explica como).
FROM node:26.15.1-alpine
ENV NODE_ENV=production
WORKDIR /app
# O servidor não tem dependência de produção: o Node roda os arquivos .ts direto.
# Se um dia houver, acrescente aqui: COPY package.json package-lock.json .npmrc ./
#                                    RUN npm ci --omit=dev --ignore-scripts
# Arquivos do root e app rodando como "node": ele lê, mas não altera o próprio código.
COPY package.json ./
COPY src ./src
USER node
EXPOSE 8080
HEALTHCHECK --interval=30s --timeout=5s --start-period=10s \
  CMD ["node", "-e", "fetch('http://127.0.0.1:8080/health').then(r=>process.exit(r.ok?0:1),()=>process.exit(1))"]
CMD ["node", "src/server/main.ts"]
