# 🚀 Guia Oficial de Containerização e Deploy 100% Gratuito - AGON PWA

Este guia explica como executar toda a stack do **Agon** em containers Docker e como colocá-lo no ar **sem gastar 1 centavo**, com **domínio próprio**, **certificado SSL HTTPS** e funcionamento **100% nativo como PWA (Progressive Web App)** em celulares e desktops.

---

## 📦 PARTE 1: Executando a Stack Completa no Docker

A aplicação é orquestrada em 3 microsserviços distribuídos:
1. `agon-database`: PostgreSQL 16 Alpine com persistência em volume (`agon_pgdata`).
2. `agon-backend`: NestJS + Express (Node 20 Alpine) com Helmet, DTOs e JWT.
3. `agon-frontend`: React + Vite + Nginx Alpine servindo o PWA com cache e proxy reverso.

### 1. Pré-requisitos
- [Docker Desktop](https://www.docker.com/products/docker-desktop/) instalado e ativo.

### 2. Passo a Passo Local
Na raiz do projeto:

```bash
# 1. Copie o arquivo de variáveis de ambiente
cp .env.docker.example .env

# 2. Inicie todos os containers em segundo plano
docker compose up -d --build

# 3. Verifique se todos os serviços estão saudáveis (healthy/running)
docker compose ps

# 4. Acompanhe os logs em tempo real
docker compose logs -f
```

### 3. Acessos Locais
- **Frontend PWA:** [http://localhost](http://localhost) (ou porta definida no `.env`)
- **Backend API:** [http://localhost:3000/api/v1](http://localhost:3000/api/v1)
- **Healthcheck:** [http://localhost:3000/api/v1/health](http://localhost:3000/api/v1/health)
- **Banco de Dados:** `localhost:5432` (Usuário: `agon_user`, Banco: `agon_db`)

Para parar a aplicação:
```bash
docker compose down
```

---

## 🌐 PARTE 2: Como Ter um Domínio Próprio 100% Grátis

Para que o **PWA seja instalável** no celular e funcione offline, o navegador **exige obrigatoriamente HTTPS (SSL)**. Escolha uma das opções gratuitas abaixo:

### Opção 1: Cloudflare Tunnels (A Mais Fácil e Segura - Zero Port Forwarding)
O Cloudflare Tunnels cria um túnel seguro direto do seu container ou servidor para a nuvem da Cloudflare, com **SSL automático**, proteção contra ataques DDoS e **sem precisar abrir portas no seu roteador**:

1. Crie uma conta gratuita em [cloudflare.com](https://dash.cloudflare.com/).
2. Vá em **Zero Trust** > **Networks** > **Tunnels**.
3. Clique em **Create a Tunnel** e selecione **Cloudflared**.
4. O Cloudflare gera um comando simples do Docker:
   ```bash
   docker run -d cloudflare/cloudflared:latest tunnel --no-autoupdate run --token SEU_TOKEN_AQUI
   ```
5. Aponte o túnel para `http://agon-frontend:80`.
6. Pronto! Você ganha uma URL HTTPS com seu domínio ou subdomínio Cloudflare.

### Opção 2: Subdomínio `is-a.dev` (Para Desenvolvedores)
- Acesse [is-a.dev](https://www.is-a.dev/).
- Permite registrar domínios como `agon.is-a.dev` ou `seunome-agon.is-a.dev` gratuitamente abrindo um Pull Request no repositório oficial do GitHub deles.
- Você aponta para o IP da sua VPS ou para a Cloudflare.

### Opção 3: DuckDNS (Rápido e Suporta IP Dinâmico)
- Acesse [duckdns.org](https://www.duckdns.org/) e faça login com GitHub ou Google.
- Crie um subdomínio (ex: `agon-tracker.duckdns.org`).
- Aponte para o IP público da sua máquina ou servidor.

---

## ☁️ PARTE 3: Onde Hospedar Tudo 100% de Graça

### 🏆 Opção Recomendada: Oracle Cloud (Always Free Tier)
A Oracle Cloud oferece a **melhor infraestrutura gratuita do mundo** para rodar Docker Compose:
- **Recursos Gratuitos Vitalícios:**
  - Até 4 OCPUs (Processadores ARM Ampere).
  - **24 GB de Memória RAM** (mais que suficiente para rodar dezenas de containers).
  - 200 GB de armazenamento SSD NVMe.
  - **1 IP Público Estático IPv4 gratuito**.

#### Passo a Passo no Servidor Oracle Cloud:
1. Crie uma conta em [oracle.com/cloud/free](https://www.oracle.com/cloud/free/).
2. Crie uma instância de computação (Compute Instance) usando **Ubuntu 22.04 LTS**.
3. Acesse seu servidor via SSH:
   ```bash
   ssh -i sua-chave.key ubuntu@SEU_IP_PUBLICO
   ```
4. Instale o Docker e Docker Compose:
   ```bash
   sudo apt update && sudo apt install -y docker.io docker-compose-v2
   sudo usermod -aG docker $USER
   ```
5. Clone o repositório do Agon:
   ```bash
   git clone https://github.com/SEU_USUARIO/Agon.git
   cd Agon
   cp .env.docker.example .env
   ```
6. Inicie os containers:
   ```bash
   docker compose up -d --build
   ```
7. Libere as portas 80 e 443 nas Regras de Entrada (Ingress Rules) do painel da Oracle Cloud e no firewall local:
   ```bash
   sudo iptables -I INPUT 6 -m state --state NEW -p tcp --dport 80 -j ACCEPT
   sudo iptables -I INPUT 6 -m state --state NEW -p tcp --dport 443 -j ACCEPT
   sudo netfilter-persistent save
   ```

---

### ⚡ Opção Alternativa: Deploy Serverless Híbrido (Zero Manutenção)
Se você não quiser gerenciar uma VPS Linux, pode separar a stack em serviços gerenciados 100% gratuitos:

| Componente | Plataforma Recomendada | Custo | Vantagens |
| :--- | :--- | :--- | :--- |
| **Frontend PWA** | [Cloudflare Pages](https://pages.cloudflare.com/) ou [Vercel](https://vercel.com/) | Grátis | CDN Global, HTTPS automático, deploy automático ao dar `git push` |
| **Backend NestJS** | [Render](https://render.com/) ou [Koyeb](https://www.koyeb.com/) | Grátis | Web service Node.js gerenciado com SSL e healthcheck |
| **PostgreSQL** | [Neon.tech](https://neon.tech/) ou [Supabase](https://supabase.com/) | Grátis | Banco Serverless escalável com backups e RLS |

---

## 📱 PARTE 4: Como Instalar o Agon como PWA 100% Funcional

Depois de colocar o site no ar em HTTPS:

### No Android (Google Chrome):
1. Acesse o seu domínio (ex: `https://agon.duckdns.org` ou seu domínio Cloudflare).
2. O aplicativo exibirá automaticamente o banner do Agon: **"Instalar Agon no Aparelho"**.
3. Toque em **Instalar** (ou abra o menu dos 3 pontinhos do Chrome e selecione **Adicionar à tela inicial**).
4. O ícone oficial do Agon aparecerá na sua gaveta de aplicativos, abrindo em tela cheia (sem barra de navegador), como um app nativo da Google Play Store!

### No iPhone / iPad (Safari):
1. Abra a URL no **Safari** (o iOS exige o Safari para instalar PWAs).
2. Toque no botão de **Compartilhar** (ícone do quadrado com a seta para cima na barra inferior).
3. Role para baixo e selecione **Adicionar à Tela de Início** (Add to Home Screen).
4. Toque em **Adicionar**.
5. O app funcionará em modo standalone nativo com suporte a gestos e cache offline.

---

## 🛡️ Checklist de Produção

- [x] Senhas do banco de dados alteradas no `.env`.
- [x] Chave secreta `JWT_SECRET` com pelo menos 32 caracteres aleatórios.
- [x] Nginx configurado com compressão Gzip e `try_files` para SPA.
- [x] Service worker configurado com headers anti-cache para atualizações instantâneas.
- [x] HTTPS ativo para habilitar a instalação PWA e persistência offline.
