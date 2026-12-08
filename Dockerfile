# ==============================================================================
# ESTÁGIO 1: BUILD DO FRONTEND PWA (VITE + REACT)
# ==============================================================================
FROM node:22-alpine AS builder

WORKDIR /app

# Variáveis de build do Supabase para o Vite
ARG VITE_SUPABASE_URL
ARG VITE_SUPABASE_ANON_KEY
ENV VITE_SUPABASE_URL=$VITE_SUPABASE_URL
ENV VITE_SUPABASE_ANON_KEY=$VITE_SUPABASE_ANON_KEY

# Instalar dependências aproveitando cache de camadas
COPY package*.json ./
RUN npm ci

# Copiar arquivos do código fonte
COPY . .

# Compilação otimizada para produção
RUN npm run build

# ==============================================================================
# ESTÁGIO 2: RUNTIME NGINX LEVE & SEGURO
# ==============================================================================
FROM nginx:alpine AS runner

# Copiar build estático do estágio 1
COPY --from=builder /app/dist /usr/share/nginx/html

# Copiar configuração customizada do Nginx
COPY docker/nginx.conf /etc/nginx/conf.d/default.conf

# Expor porta HTTP
EXPOSE 80

# Healthcheck do container
HEALTHCHECK --interval=30s --timeout=5s --start-period=5s --retries=3 \
  CMD wget --quiet --tries=1 --spider http://localhost/health || exit 1

CMD ["nginx", "-g", "daemon off;"]
