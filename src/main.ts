import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';

async function bootstrap(): Promise<void> {
  // Sem HTTP nesta fase: o serviço roda agendamentos. A API da interface entra na próxima etapa.
  const app = await NestFactory.createApplicationContext(AppModule, {
    logger: ['log', 'warn', 'error'],
  });
  app.enableShutdownHooks();
}

bootstrap().catch((err) => {
  console.error('Falha ao iniciar o CEConnectSync:', err);
  process.exit(1);
});
