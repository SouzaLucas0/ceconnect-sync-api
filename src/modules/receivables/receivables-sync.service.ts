import { Injectable, Logger } from '@nestjs/common';
import { SettingsRepository } from '../../persistence/settings.repository';
import { FirebirdService } from '../../common/firebird/firebird.service';
import { CredentialsService } from '../../common/validator/credentials.service';
import { ApiClientService } from '../../common/http/api-client.service';
import { LogFilesService } from '../../common/logs/log-files.service';
import { CLIENTS_SQL, TITLES_SQL } from './queries';
import { Cliente, Titulo, cliente, titulo, text } from './mappers';

export const TITLES_KEY = 'receivables_titles';
export const CLIENTS_KEY = 'receivables_clients';

const PATH_TITULOS = '/integracao/api/v1/titulos/';
const PATH_CLIENTES = '/integracao/api/v1/clientes/';

@Injectable()
export class ReceivablesSyncService {
  private readonly logger = new Logger('Receivables');

  constructor(
    private readonly settings: SettingsRepository,
    private readonly firebird: FirebirdService,
    private readonly credentials: CredentialsService,
    private readonly api: ApiClientService,
    private readonly logs: LogFilesService,
  ) {}

  async syncTitles(): Promise<void> {
    const integ = await this.settings.getIntegration(TITLES_KEY);
    if (!integ || !integ.enabled) {
      this.logger.log('integração de títulos desabilitada');
      return;
    }
    if (!integ.credentialId) {
      throw new Error('integração de títulos sem credencial configurada');
    }

    const cred = await this.credentials.fetchCredential(integ.credentialId);
    const rows = await this.firebird.query(TITLES_SQL, [integ.empresa]);

    const titulos: Titulo[] = [];
    for (const row of rows) {
      const t = titulo(row);
      if (!t) {
        this.logs.specific('sem-cnpj', {
          modulo: TITLES_KEY,
          documento: text(row.numero),
          parcela: text(row.parcela),
          cliente: text(row.nome),
        });
        continue;
      }
      titulos.push(t);
    }

    this.logger.log(
      `títulos lidos: ${rows.length}, a enviar: ${titulos.length}, deixados de fora: ${rows.length - titulos.length}`,
    );

    // A API recusa lista vazia. Nesse caso não há o que enviar.
    if (titulos.length === 0) {
      this.logs.apiResponse(TITLES_KEY, {
        status: null,
        resposta: 'não enviado: nenhum título em aberto',
      });
      this.logger.warn('nenhum título em aberto para enviar');
      return;
    }

    await this.api.post(
      TITLES_KEY,
      `${cred.url.replace(/\/+$/, '')}${PATH_TITULOS}`,
      cred.token,
      { completo: true, titulos },
    );
  }

  async syncClients(): Promise<void> {
    const integ = await this.settings.getIntegration(CLIENTS_KEY);
    if (!integ || !integ.enabled) {
      this.logger.log('integração de clientes desabilitada');
      return;
    }
    if (!integ.credentialId) {
      throw new Error('integração de clientes sem credencial configurada');
    }

    const cred = await this.credentials.fetchCredential(integ.credentialId);
    const rows = await this.firebird.query(CLIENTS_SQL, [integ.empresa]);

    const clientes: Cliente[] = [];
    const porCnpj = new Map<string, string[]>();

    for (const row of rows) {
      const c = cliente(row);
      if (!c) {
        this.logs.specific('sem-cnpj', {
          modulo: CLIENTS_KEY,
          cliente: text(row.razao),
        });
        continue;
      }
      clientes.push(c);
      const nomes = porCnpj.get(c.cnpj) ?? [];
      nomes.push(c.razao ?? '');
      porCnpj.set(c.cnpj, nomes);
    }

    // CNPJ repetido: enviamos todos, e registramos as ocorrências.
    for (const [cnpj, nomes] of porCnpj) {
      if (nomes.length > 1) {
        this.logs.specific('cnpj-duplicado', { modulo: CLIENTS_KEY, cnpj, razoes: nomes });
      }
    }

    this.logger.log(
      `clientes lidos: ${rows.length}, a enviar: ${clientes.length}, deixados de fora: ${rows.length - clientes.length}`,
    );

    if (clientes.length === 0) {
      this.logs.apiResponse(CLIENTS_KEY, {
        status: null,
        resposta: 'não enviado: nenhum cliente',
      });
      return;
    }

    await this.api.post(
      CLIENTS_KEY,
      `${cred.url.replace(/\/+$/, '')}${PATH_CLIENTES}`,
      cred.token,
      { clientes },
    );
  }
}
