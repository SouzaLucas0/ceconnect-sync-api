import { Controller, Get } from '@nestjs/common';
import { SettingsRepository } from '../persistence/settings.repository';
import { RECEIVABLES_KEYS } from '../modules/receivables/receivables-sync.service';

@Controller('api/status')
export class StatusController {
  constructor(private readonly settings: SettingsRepository) {}

  @Get()
  async status() {
    const [integracoes, ultimas] = await Promise.all([
      this.settings.listIntegrations(),
      this.settings.listLastRuns(),
    ]);

    return {
      ok: true,
      servico: 'CEConnectSync',
      agora: new Date().toISOString(),
      integracoes: RECEIVABLES_KEYS.map((chave) => {
        const integ = integracoes.find((i) => i.moduleKey === chave);
        const run = ultimas.get(chave);
        return {
          chave,
          habilitada: integ?.enabled ?? false,
          ultimaExecucao: run
            ? { quando: run.finishedAt, ok: run.ok, mensagem: run.mensagem }
            : null,
        };
      }),
    };
  }
}
