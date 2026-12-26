import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { ValidationPipe, Logger } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import helmet from 'helmet';
import { AppModule } from './app.module';

async function bootstrap() {
  const logger = new Logger('AgonBootstrap');
  const app = await NestFactory.create(AppModule);

  const port = process.env.PORT || 3000;
  const enableSwagger =
    process.env.NODE_ENV !== 'production' || process.env.SWAGGER_ENABLED === 'true';

  // 1. Camada de Segurança HTTP com Helmet (Anti-Sniffing, Anti-Clickjacking, HSTS)
  app.use(
    helmet({
      crossOriginResourcePolicy: { policy: 'cross-origin' },
      contentSecurityPolicy: enableSwagger ? false : undefined
    })
  );

  // 2. Política Restrita de CORS
  const configuredOrigins = process.env.CORS_ORIGIN
    ? process.env.CORS_ORIGIN.split(',').map(o => o.trim()).filter(Boolean)
    : ['http://localhost:5173', 'http://localhost:4173', 'capacitor://localhost'];

  const corsOrigins = Array.from(
    new Set([
      ...configuredOrigins,
      ...(enableSwagger ? [`http://localhost:${port}`, `http://127.0.0.1:${port}`] : [])
    ])
  );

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

  // 5. Documentação Interativa OpenAPI / Swagger (desativada em produção salvo SWAGGER_ENABLED=true)
  if (enableSwagger) {
    const swaggerConfig = new DocumentBuilder()
      .setTitle('NoxarFit API')
      .setDescription(
        'API REST oficial do NoxarFit Gym Tracker — autenticação JWT, perfil do atleta, rotinas de treino, sessões e histórico de peso corporal.'
      )
      .setVersion('1.0.0')
      .setContact('NoxarFit', 'https://noxarfit.app', 'contato@noxarfit.app')
      .addBearerAuth(
        {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'JWT',
          description: 'Informe o token JWT retornado por POST /api/v1/auth/login'
        },
        'JWT-auth'
      )
      .addTag('Health', 'Monitoramento e status de disponibilidade do serviço')
      .addTag('Auth', 'Cadastro, login e validação de sessão JWT')
      .addTag('Users', 'Perfil e métricas de sequência (streak) do atleta')
      .addTag('Routines', 'Gerenciamento de fichas e rotinas de treino')
      .addTag('Workouts', 'Registro de sessões concluídas, histórico e peso corporal')
      .build();

    const document = SwaggerModule.createDocument(app, swaggerConfig);
    SwaggerModule.setup('api/docs', app, document, {
      swaggerOptions: {
        persistAuthorization: true
      }
    });
  }

  await app.listen(port);

  logger.log(`=======================================================`);
  logger.log(`⚔️  AGON BACKEND (NestJS + Express) OPERACIONAL`);
  logger.log(`🚀  Porta: http://localhost:${port}/api/v1`);
  if (enableSwagger) {
    logger.log(`📚  Swagger Docs: http://localhost:${port}/api/docs`);
    logger.log(`📄  OpenAPI JSON: http://localhost:${port}/api/docs-json`);
  }
  logger.log(`🛡️  Segurança: Helmet, CORS Restrito, Throttler e DTOs`);
  logger.log(`=======================================================`);
}

bootstrap().catch(err => {
  console.error('Falha crítica ao iniciar backend Agon:', err);
  process.exit(1);
});
