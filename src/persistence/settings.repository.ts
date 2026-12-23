import { Inject, Injectable } from '@nestjs/common';
import { Pool } from 'pg';
import { PG_POOL } from './tokens';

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

@Injectable()
export class SettingsRepository {
  constructor(@Inject(PG_POOL) private readonly pool: Pool) {}

  async getFirebird(): Promise<FirebirdConfig> {
    const r = await this.pool.query(
      'SELECT host, port, database_path, username, password FROM firebird_config WHERE id = 1',
    );
    if (r.rowCount === 0) {
      throw new Error('Configuração do Firebird não encontrada');
    }
    const row = r.rows[0];
    return {
      host: row.host,
      port: row.port,
      database: row.database_path,
      user: row.username,
      password: row.password,
    };
  }

  async getFirebirdPublic(): Promise<FirebirdConfigPublic | null> {
    const r = await this.pool.query(
      `SELECT host, port, database_path, username, (password <> '') AS senha_definida
       FROM firebird_config WHERE id = 1`,
    );
    if (r.rowCount === 0) return null;
    const row = r.rows[0];
    return {
      host: row.host,
      port: row.port,
      database: row.database_path,
      user: row.username,
      senhaDefinida: row.senha_definida,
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
    const existe = await this.pool.query('SELECT 1 FROM firebird_config WHERE id = 1');

    if (existe.rowCount === 0) {
      if (!cfg.password) {
        throw new Error('a senha é obrigatória na primeira configuração');
      }
      await this.pool.query(
        `INSERT INTO firebird_config (id, host, port, database_path, username, password)
         VALUES (1, $1, $2, $3, $4, $5)`,
        [cfg.host, cfg.port, cfg.database, cfg.user, cfg.password],
      );
      return;
    }

    if (cfg.password) {
      await this.pool.query(
        `UPDATE firebird_config SET host = $1, port = $2, database_path = $3, username = $4, password = $5
         WHERE id = 1`,
        [cfg.host, cfg.port, cfg.database, cfg.user, cfg.password],
      );
    } else {
      await this.pool.query(
        `UPDATE firebird_config SET host = $1, port = $2, database_path = $3, username = $4 WHERE id = 1`,
        [cfg.host, cfg.port, cfg.database, cfg.user],
      );
    }
  }

  async getIntegration(moduleKey: string): Promise<IntegrationConfig | null> {
    const r = await this.pool.query(
      'SELECT module_key, credential_id, enabled, schedules, empresa FROM integration WHERE module_key = $1',
      [moduleKey],
    );
    return r.rowCount === 0 ? null : this.toIntegration(r.rows[0]);
  }

  async listIntegrations(): Promise<IntegrationConfig[]> {
    const r = await this.pool.query(
      'SELECT module_key, credential_id, enabled, schedules, empresa FROM integration ORDER BY module_key',
    );
    return r.rows.map((row) => this.toIntegration(row));
  }

  async saveIntegration(
    moduleKey: string,
    data: { credentialId: string | null; enabled: boolean; schedules: string[]; empresa: string },
  ): Promise<void> {
    await this.pool.query(
      `INSERT INTO integration (module_key, credential_id, enabled, schedules, empresa)
       VALUES ($1, $2, $3, $4, $5)
       ON CONFLICT (module_key) DO UPDATE SET
         credential_id = EXCLUDED.credential_id,
         enabled = EXCLUDED.enabled,
         schedules = EXCLUDED.schedules,
         empresa = EXCLUDED.empresa`,
      [moduleKey, data.credentialId, data.enabled, data.schedules, data.empresa],
    );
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

  private toIntegration(row: any): IntegrationConfig {
    return {
      moduleKey: row.module_key,
      credentialId: row.credential_id ?? null,
      enabled: row.enabled,
      schedules: row.schedules ?? [],
      empresa: String(row.empresa).trim(),
    };
  }
}
