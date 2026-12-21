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

export interface IntegrationConfig {
  moduleKey: string;
  credentialId: string | null;
  enabled: boolean;
  schedules: string[];
  empresa: string;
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
