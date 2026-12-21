import { Injectable } from '@nestjs/common';
import Firebird from 'node-firebird';
import { SettingsRepository } from '../../persistence/settings.repository';

@Injectable()
export class FirebirdService {
  constructor(private readonly settings: SettingsRepository) {}

  // Abre uma conexão a cada consulta e a fecha em seguida, para não manter sessão aberta.
  async query<T = Record<string, any>>(sql: string, params: unknown[]): Promise<T[]> {
    const cfg = await this.settings.getFirebird();
    const options = {
      host: cfg.host,
      port: cfg.port,
      database: cfg.database,
      user: cfg.user,
      password: cfg.password,
      lowercase_keys: true,
      encoding: 'UTF8' as const,
    };

    return new Promise<T[]>((resolve, reject) => {
      Firebird.attach(options, (attachErr: any, db: any) => {
        if (attachErr) return reject(attachErr);
        db.query(sql, params, (queryErr: any, rows: T[]) => {
          db.detach(() => {
            if (queryErr) reject(queryErr);
            else resolve(rows);
          });
        });
      });
    });
  }
}
