import { ValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { AppModule } from './app.module';
import { HttpExceptionFilter } from './common/filters/http-exception.filter';
import { LoggingInterceptor } from './common/interceptors/logging.interceptor';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  // Todas las rutas REST cuelgan de /api (deja la raiz "/" libre para la interfaz web)
  app.setGlobalPrefix('api');

  // Valida cada peticion contra su DTO antes de llegar al controller:
  // whitelist: elimina campos que el DTO no declara
  // forbidNonWhitelisted: en vez de eliminarlos, responde 400 si llegan campos de mas
  // transform: convierte el body en una instancia real del DTO
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );

  // Aspectos globales (AOP): auditoria de peticiones y manejo uniforme de excepciones
  app.useGlobalInterceptors(new LoggingInterceptor());
  app.useGlobalFilters(new HttpExceptionFilter());

  // Configuracion del documento OpenAPI que genera Swagger
  const swaggerConfig = new DocumentBuilder()
    .setTitle('Catalogo de Muestras Planetarias')
    .setDescription(
      'API REST para catalogar muestras geologicas y anomalias biologicas',
    )
    .setVersion('1.0')
    .build();
  const swaggerDocument = SwaggerModule.createDocument(app, swaggerConfig);
  // La interfaz queda en /api/docs y el JSON crudo en /api/docs-json
  SwaggerModule.setup('api/docs', app, swaggerDocument);

  // El puerto sale del .env, no esta escrito a mano; si falta, falla con un error claro
  const configService = app.get(ConfigService);
  await app.listen(configService.getOrThrow<number>('PORT'));
}
void bootstrap();
