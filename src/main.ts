import 'reflect-metadata';
import * as path from 'path';
import { NestFactory } from '@nestjs/core';
import { NestExpressApplication } from '@nestjs/platform-express';
import { AppModule } from './app.module';

async function bootstrap(): Promise<void> {
  const app = await NestFactory.create<NestExpressApplication>(AppModule, {
    logger: ['log', 'warn', 'error'],
  });

  // Interface construída pelo repositório do front, copiada para a pasta public.
  app.useStaticAssets(path.join(__dirname, '..', 'public'));

  const host = process.env.HOST ?? '127.0.0.1';
  const port = Number(process.env.PORT ?? 4002);
  await app.listen(port, host);
  app.enableShutdownHooks();
}

bootstrap().catch((err) => {
  console.error('Falha ao iniciar o CEConnectSync:', err);
  process.exit(1);
});
