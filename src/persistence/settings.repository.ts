import { Inject, Injectable } from '@nestjs/common';
import { Pool } from 'pg';
import { PG_POOL } from './tokens';
import { ParamsStore, FirebirdParams, IntegrationParams } from './params.store';

export interface FirebirdConfig {
  host: string;
  port: number;
  database: string;
  user: string;
  password: string;
}

// Versão segura para a interface: nunca devolve a senha.
export interface FirebirdConfigPublic {
  host: string;
  port: number;
  database: string;
  user: string;
  senhaDefinida: boolean;
}

export interface IntegrationConfig {
  moduleKey: string;
  credentialId: string | null;
  enabled: boolean;
  schedules: string[];
  empresa: string;
}

export interface LastRun {
  moduleKey: string;
  finishedAt: string;
  ok: boolean;
  mensagem: string | null;
}

// Configuração (Firebird e integrações) fica em params.json.
// Apenas o status da última execução fica no Postgres.
@Injectable()
export class SettingsRepository {
  constructor(
    @Inject(PG_POOL) private readonly pool: Pool,
    private readonly params: ParamsStore,
  ) {}

  async getFirebird(): Promise<FirebirdConfig> {
    const f = this.params.read().firebird;
    if (!f) {
      throw new Error('Configuração do Firebird não encontrada');
    }
    return { host: f.host, port: f.port, database: f.database, user: f.user, password: f.password };
  }

  async getFirebirdPublic(): Promise<FirebirdConfigPublic | null> {
    const f = this.params.read().firebird;
    if (!f) return null;
    return {
      host: f.host,
      port: f.port,
      database: f.database,
      user: f.user,
      senhaDefinida: !!f.password,
    };
  }

  // Senha em branco na atualização mantém a senha já gravada.
  async saveFirebird(cfg: {
    host: string;
    port: number;
    database: string;
    user: string;
    password?: string;
  }): Promise<void> {
    const atual = this.params.read();
    const senhaAtual = atual.firebird?.password;

    if (!senhaAtual && !cfg.password) {
      throw new Error('a senha é obrigatória na primeira configuração');
    }

    const novo: FirebirdParams = {
      host: cfg.host,
      port: cfg.port,
      database: cfg.database,
      user: cfg.user,
      password: cfg.password || senhaAtual!,
    };
    this.params.write({ ...atual, firebird: novo });
  }

  async getIntegration(moduleKey: string): Promise<IntegrationConfig | null> {
    const item = this.params.read().integrations?.[moduleKey];
    return item ? this.toIntegration(moduleKey, item) : null;
  }

  async listIntegrations(): Promise<IntegrationConfig[]> {
    const todas = this.params.read().integrations ?? {};
    return Object.keys(todas)
      .sort()
      .map((key) => this.toIntegration(key, todas[key]));
  }

  async saveIntegration(
    moduleKey: string,
    data: { credentialId: string | null; enabled: boolean; schedules: string[]; empresa: string },
  ): Promise<void> {
    const atual = this.params.read();
    const integrations = { ...(atual.integrations ?? {}) };
    integrations[moduleKey] = {
      credentialId: data.credentialId,
      enabled: data.enabled,
      schedules: data.schedules,
      empresa: data.empresa,
    };
    this.params.write({ ...atual, integrations });
  }

  async setLastRun(moduleKey: string, ok: boolean, mensagem: string | null): Promise<void> {
    await this.pool.query(
      `INSERT INTO last_run (module_key, finished_at, ok, mensagem)
       VALUES ($1, NOW(), $2, $3)
       ON CONFLICT (module_key) DO UPDATE SET
         finished_at = EXCLUDED.finished_at,
         ok = EXCLUDED.ok,
         mensagem = EXCLUDED.mensagem`,
      [moduleKey, ok, mensagem],
    );
  }

  async listLastRuns(): Promise<Map<string, LastRun>> {
    const r = await this.pool.query(
      'SELECT module_key, finished_at, ok, mensagem FROM last_run',
    );
    const mapa = new Map<string, LastRun>();
    for (const row of r.rows) {
      mapa.set(row.module_key, {
        moduleKey: row.module_key,
        finishedAt: new Date(row.finished_at).toISOString(),
        ok: row.ok,
        mensagem: row.mensagem,
      });
    }
    return mapa;
  }

  private toIntegration(moduleKey: string, item: IntegrationParams): IntegrationConfig {
    return {
      moduleKey,
      credentialId: item.credentialId ?? null,
      enabled: item.enabled ?? true,
      schedules: item.schedules ?? [],
      empresa: String(item.empresa ?? '01').trim(),
    };
  }
}
