import { Injectable, Logger, OnApplicationBootstrap } from '@nestjs/common';
import { SchedulerRegistry } from '@nestjs/schedule';
import { CronJob } from 'cron';
import { SettingsRepository } from '../../persistence/settings.repository';
import {
  CLIENTS_KEY,
  RECEIVABLES_KEYS,
  ReceivablesSyncService,
  TITLES_KEY,
} from './receivables-sync.service';

export const TIMEZONE = 'America/Manaus';

// Valida uma expressão cron antes de salvar.
export function cronValido(expr: string): boolean {
  try {
    new CronJob(expr, () => undefined, null, false, TIMEZONE);
    return true;
  } catch {
    return false;
  }
}

export interface ResultadoExecucao {
  ok: boolean;
  mensagem: string;
}

@Injectable()
export class ReceivablesSchedulerService implements OnApplicationBootstrap {
  private readonly logger = new Logger('Scheduler');
  private readonly emExecucao = new Set<string>();

  constructor(
    private readonly registry: SchedulerRegistry,
    private readonly settings: SettingsRepository,
    private readonly sync: ReceivablesSyncService,
  ) {}

  async onApplicationBootstrap(): Promise<void> {
    await this.reload();
  }

  // Recria todos os agendamentos a partir do banco. Chamado ao iniciar e após cada alteração.
  async reload(): Promise<void> {
    for (const name of Array.from(this.registry.getCronJobs().keys())) {
      this.registry.deleteCronJob(name);
    }

    for (const key of RECEIVABLES_KEYS) {
      const integ = await this.settings.getIntegration(key);
      if (!integ || !integ.enabled) continue;

      integ.schedules.forEach((expr, index) => {
        const name = `${key}#${index}`;
        if (!cronValido(expr)) {
          this.logger.error(`expressão inválida em ${name}: ${expr}`);
          return;
        }
        const job = new CronJob(expr, () => void this.run(key), null, true, TIMEZONE);
        this.registry.addCronJob(name, job);
        this.logger.log(`agendado ${name}: ${expr} (${TIMEZONE})`);
      });
    }
  }

  // Execução manual ou agendada. Não roda duas vezes ao mesmo tempo para a mesma integração.
  async run(key: string): Promise<ResultadoExecucao> {
    if (this.emExecucao.has(key)) {
      return { ok: false, mensagem: 'já em execução' };
    }
    this.emExecucao.add(key);

    try {
      const mensagem =
        key === TITLES_KEY ? await this.sync.syncTitles() : await this.sync.syncClients();
      await this.settings.setLastRun(key, true, mensagem);
      return { ok: true, mensagem };
    } catch (err) {
      const mensagem = (err as Error).message;
      this.logger.error(`${key}: ${mensagem}`);
      await this.settings.setLastRun(key, false, mensagem).catch(() => undefined);
      return { ok: false, mensagem };
    } finally {
      this.emExecucao.delete(key);
    }
  }
}

export { CLIENTS_KEY };
