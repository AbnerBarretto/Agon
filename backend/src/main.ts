import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { ValidationPipe, Logger } from '@nestjs/common';
import helmet from 'helmet';
import { AppModule } from './app.module';

async function bootstrap() {
  const logger = new Logger('AgonBootstrap');
  const app = await NestFactory.create(AppModule);

  // 1. Camada de Segurança HTTP com Helmet (Anti-Sniffing, Anti-Clickjacking, HSTS)
  app.use(
    helmet({
      crossOriginResourcePolicy: { policy: 'cross-origin' },
      contentSecurityPolicy: process.env.NODE_ENV === 'production' ? undefined : false
    })
  );

  // 2. Política Restrita de CORS
  const corsOrigins = process.env.CORS_ORIGIN
    ? process.env.CORS_ORIGIN.split(',').map(o => o.trim())
    : ['http://localhost:5173', 'http://localhost:4173', 'capacitor://localhost'];

  app.enableCors({
    origin: (origin, callback) => {
      // Permite requisições sem origin (mobile apps, Postman, curl locais) ou contidas na lista
      if (!origin || corsOrigins.includes(origin) || corsOrigins.includes('*')) {
        callback(null, true);
      } else {
        callback(new Error(`Origem não permitida pelo CORS: ${origin}`));
      }
    },
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'Accept'],
    credentials: true
  });

  // 3. Prefixo Global das Rotas da API
  app.setGlobalPrefix('api/v1');

  // 4. Blindagem Global contra Mass Assignment e Injeção de Dados (DTOs)
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true, // Remove campos não declarados no DTO
      forbidNonWhitelisted: true, // Rejeita e devolve 400 se houver campos suspeitos
      transform: true, // Converte tipos primitivos automaticamente
      stopAtFirstError: false
    })
  );

  const port = process.env.PORT || 3000;
  await app.listen(port);

  logger.log(`=======================================================`);
  logger.log(`⚔️  AGON BACKEND (NestJS + Express) OPERACIONAL`);
  logger.log(`🚀  Porta: http://localhost:${port}/api/v1`);
  logger.log(`🛡️  Segurança: Helmet, CORS Restrito, Throttler e DTOs`);
  logger.log(`=======================================================`);
}

bootstrap().catch(err => {
  console.error('Falha crítica ao iniciar backend Agon:', err);
  process.exit(1);
});
