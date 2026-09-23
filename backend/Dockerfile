# ==============================================================================
# ESTÁGIO 1: BUILD DO BACKEND NESTJS
# ==============================================================================
FROM node:20-alpine AS builder

WORKDIR /app

# Cachear instalação de dependências
COPY package*.json tsconfig.json ./
RUN npm ci

# Copiar código fonte
COPY src ./src

# Compilação TypeScript para dist/
RUN npm run build

# ==============================================================================
# ESTÁGIO 2: RUNTIME NODE PRODUÇÃO (ENXUTO & NÃO-ROOT)
# ==============================================================================
FROM node:20-alpine AS runner

WORKDIR /app

ENV NODE_ENV=production

# Instalar apenas dependências de produção
COPY package*.json ./
RUN npm ci --omit=dev && npm cache clean --force

# Copiar arquivos compilados do estágio anterior
COPY --from=builder /app/dist ./dist

# Utilizar usuário não-root nativo do Alpine para segurança
USER node

EXPOSE 3000

# Healthcheck do container backend
HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD wget --quiet --tries=1 --spider http://localhost:3000/api/v1/health || exit 1

CMD ["node", "dist/main.js"]
