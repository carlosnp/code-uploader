import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { Logger, ValidationPipe } from '@nestjs/common';
import { optionsCors } from './cors';

async function bootstrap() {
  /** Prefijo y puerto de la API */
  const prefix = 'api';
  /** Puerto y host de la API */
  const PORT = process.env.PORT ?? 3000;
  /** Host de la API */
  const HOST_API = process.env.HOST_API ?? 'http://localhost:3000';
  const logger = new Logger('MAIN');
  /** Creamos la aplicación Nest */
  const app = await NestFactory.create(AppModule);
  /** Habilitamos CORS y su configuracion */
  app.enableCors(optionsCors);
  /** Prefijo global */
  app.setGlobalPrefix(prefix);
  /** Con guración global de pipes */
  app.useGlobalPipes(
    // Validadores
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
    }),
  );
  await app.listen(PORT);
  logger.log(`App running on PORT: ${PORT}`);
  logger.log(`App HOST: ${HOST_API}/${prefix}`);
}
void bootstrap();
