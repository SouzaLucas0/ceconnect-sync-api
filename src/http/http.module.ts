import { Module } from '@nestjs/common';
import { CommonModule } from '../common/common.module';
import { ReceivablesModule } from '../modules/receivables/receivables.module';
import { ConfigController } from './config.controller';
import { IntegrationsController } from './integrations.controller';
import { LogsController } from './logs.controller';
import { StatusController } from './status.controller';

// API que a interface usa. Escuta só em 127.0.0.1 e não tem login, por decisão do projeto.
@Module({
  imports: [CommonModule, ReceivablesModule],
  controllers: [StatusController, ConfigController, IntegrationsController, LogsController],
})
export class HttpModule {}
