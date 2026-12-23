import { Module } from '@nestjs/common';
import { ScheduleModule } from '@nestjs/schedule';
import { PersistenceModule } from './persistence/persistence.module';
import { CommonModule } from './common/common.module';
import { ReceivablesModule } from './modules/receivables/receivables.module';
import { HttpModule } from './http/http.module';

@Module({
  imports: [
    ScheduleModule.forRoot(),
    PersistenceModule,
    CommonModule,
    // Novos módulos (ex.: payables) entram aqui, cada um com sua API de destino.
    ReceivablesModule,
    HttpModule,
  ],
})
export class AppModule {}
