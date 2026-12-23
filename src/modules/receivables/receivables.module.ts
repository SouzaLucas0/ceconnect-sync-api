import { Module } from '@nestjs/common';
import { CommonModule } from '../../common/common.module';
import { ReceivablesSyncService } from './receivables-sync.service';
import { ReceivablesSchedulerService } from './scheduler.service';

@Module({
  imports: [CommonModule],
  providers: [ReceivablesSyncService, ReceivablesSchedulerService],
  exports: [ReceivablesSyncService, ReceivablesSchedulerService],
})
export class ReceivablesModule {}
