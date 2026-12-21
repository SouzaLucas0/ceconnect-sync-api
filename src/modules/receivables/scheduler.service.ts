import { Injectable, Logger, OnApplicationBootstrap } from '@nestjs/common';
import { SchedulerRegistry } from '@nestjs/schedule';
import { CronJob } from 'cron';
import { SettingsRepository } from '../../persistence/settings.repository';
import {
  CLIENTS_KEY,
  ReceivablesSyncService,
  TITLES_KEY,
} from './receivables-sync.service';

const TIMEZONE = 'America/Manaus';

@Injectable()
export class ReceivablesSchedulerService implements OnApplicationBootstrap {
  private readonly logger = new Logger('Scheduler');

  constructor(
    private readonly registry: SchedulerRegistry,
    private readonly settings: SettingsRepository,
    private readonly sync: ReceivablesSyncService,
  ) {}

  async onApplicationBootstrap(): Promise<void> {
    await this.reload();
  }

  // Recria todos os agendamentos a partir do banco. Chamado ao iniciar e após alterações.
  async reload(): Promise<void> {
    for (const name of Array.from(this.registry.getCronJobs().keys())) {
      this.registry.deleteCronJob(name);
    }

    for (const key of [TITLES_KEY, CLIENTS_KEY]) {
      const integ = await this.settings.getIntegration(key);
      if (!integ || !integ.enabled) continue;

      integ.schedules.forEach((expr, index) => {
        const name = `${key}#${index}`;
        try {
          const job = new CronJob(expr, () => void this.run(key), null, true, TIMEZONE);
          this.registry.addCronJob(name, job);
          this.logger.log(`agendado ${name}: ${expr} (${TIMEZONE})`);
        } catch (err) {
          this.logger.error(`expressão inválida em ${name} (${expr}): ${(err as Error).message}`);
        }
      });
    }
  }

  async run(key: string): Promise<void> {
    try {
      if (key === TITLES_KEY) {
        await this.sync.syncTitles();
      } else {
        await this.sync.syncClients();
      }
    } catch (err) {
      this.logger.error(`${key}: ${(err as Error).message}`);
    }
  }
}
