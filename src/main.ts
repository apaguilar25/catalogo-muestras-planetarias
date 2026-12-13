import { ValidationPipe } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { NestFactory } from "@nestjs/core";
import { AppModule } from "./app.module";

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  // Todas las rutas REST cuelgan de /api (deja la raiz "/" libre para la interfaz web)
  app.setGlobalPrefix("api");

  // Valida cada peticion contra su DTO antes de llegar al controller:
  // whitelist: elimina campos que el DTO no declara
  // forbidNonWhitelisted: en vez de eliminarlos, responde 400 si llegan campos de mas
  // transform: convierte el body en una instancia real del DTO
  app.useGlobalPipes(
    new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }),
  );

  // El puerto sale del .env, no esta escrito a mano; si falta, falla con un error claro
  const configService = app.get(ConfigService);
  await app.listen(configService.getOrThrow<number>("PORT"));
}
bootstrap();