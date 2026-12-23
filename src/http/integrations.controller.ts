import {
  BadGatewayException,
  BadRequestException,
  Body,
  Controller,
  Get,
  HttpCode,
  Param,
  Post,
  Put,
} from '@nestjs/common';
import { CredentialsService } from '../common/validator/credentials.service';
import { SettingsRepository } from '../persistence/settings.repository';
import {
  CLIENTS_KEY,
  RECEIVABLES_KEYS,
  TITLES_KEY,
} from '../modules/receivables/receivables-sync.service';
import { ReceivablesSchedulerService } from '../modules/receivables/scheduler.service';
import { validarChave, validarIntegracao } from './validation';

const NOMES: Record<string, string> = {
  [TITLES_KEY]: 'Títulos a receber',
  [CLIENTS_KEY]: 'Clientes',
};

@Controller('api/integrations')
export class IntegrationsController {
  constructor(
    private readonly settings: SettingsRepository,
    private readonly credentials: CredentialsService,
    private readonly scheduler: ReceivablesSchedulerService,
  ) {}

  @Get()
  async list() {
    const [integracoes, ultimas] = await Promise.all([
      this.settings.listIntegrations(),
      this.settings.listLastRuns(),
    ]);

    return RECEIVABLES_KEYS.map((chave) => {
      const integ = integracoes.find((i) => i.moduleKey === chave);
      const run = ultimas.get(chave);
      return {
        chave,
        nome: NOMES[chave],
        credentialId: integ?.credentialId ?? null,
        habilitada: integ?.enabled ?? false,
        empresa: integ?.empresa ?? '01',
        horarios: integ?.schedules ?? [],
        ultimaExecucao: run
          ? { quando: run.finishedAt, ok: run.ok, mensagem: run.mensagem }
          : null,
      };
    });
  }

  @Put(':chave')
  async save(@Param('chave') chave: string, @Body() body: any) {
    validarChave(chave);
    const dados = validarIntegracao(body);
    await this.settings.saveIntegration(chave, dados);
    await this.scheduler.reload();
    return { ok: true };
  }

  // Busca a credencial no validador e chama o endpoint de status da API externa.
  @Post(':chave/teste')
  @HttpCode(200)
  async test(@Param('chave') chave: string) {
    validarChave(chave);
    const integ = await this.settings.getIntegration(chave);
    if (!integ?.credentialId) {
      throw new BadRequestException('informe o id da credencial antes de testar');
    }

    let cred;
    try {
      cred = await this.credentials.fetchCredential(integ.credentialId);
    } catch (err) {
      throw new BadGatewayException((err as Error).message);
    }

    try {
      const res = await fetch(`${cred.url.replace(/\/+$/, '')}/integracao/api/v1/status/`, {
        headers: { Authorization: `Bearer ${cred.token}` },
      });
      const texto = await res.text();
      let corpo: unknown = texto;
      try {
        corpo = JSON.parse(texto);
      } catch {
        // resposta não-JSON segue como texto
      }
      return { ok: res.ok, httpStatus: res.status, resposta: corpo };
    } catch (err) {
      throw new BadGatewayException(`a API não respondeu: ${(err as Error).message}`);
    }
  }

  // Dispara a integração agora. O resultado aparece no status quando terminar.
  @Post(':chave/executar')
  @HttpCode(202)
  async run(@Param('chave') chave: string) {
    validarChave(chave);
    void this.scheduler.run(chave);
    return { ok: true, mensagem: 'execução iniciada' };
  }
}
