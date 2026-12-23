import { Global, Module } from '@nestjs/common';
import { Pool } from 'pg';
import { SCHEMA_SQL } from './schema';
import { PG_POOL } from './tokens';
import { SettingsRepository } from './settings.repository';
import { ParamsStore } from './params.store';

@Global()
@Module({
  providers: [
    {
      provide: PG_POOL,
      useFactory: async (): Promise<Pool> => {
        // A senha do usuário do CEConnect vem da configuração do serviço (variável de ambiente do NSSM).
        const pool = new Pool({
          host: process.env.PG_HOST ?? '127.0.0.1',
          port: Number(process.env.PG_PORT ?? 5432),
          database: process.env.PG_DATABASE ?? 'ceconnect',
          user: process.env.PG_USER ?? 'ceconnect',
          password: process.env.PG_PASSWORD,
        });
        await pool.query(SCHEMA_SQL);
        return pool;
      },
    },
    ParamsStore,
    SettingsRepository,
  ],
  exports: [PG_POOL, SettingsRepository, ParamsStore],
})
export class PersistenceModule {}
