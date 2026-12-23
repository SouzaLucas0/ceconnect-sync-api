import { Injectable } from '@nestjs/common';
import * as fs from 'fs';
import * as path from 'path';

// Pasta de dados do serviço. Logs e params.json ficam aqui.
export const DATA_DIR = process.env.CEC_DATA_DIR ?? 'C:\\ProgramData\\CEConnect\\data';
export const PARAMS_FILE = process.env.CEC_PARAMS_FILE ?? path.join(DATA_DIR, 'params.json');

export interface FirebirdParams {
  host: string;
  port: number;
  database: string;
  user: string;
  password: string;
}

export interface IntegrationParams {
  credentialId: string | null;
  enabled: boolean;
  schedules: string[];
  empresa: string;
}

export interface ParamsFile {
  firebird?: FirebirdParams | null;
  integrations?: Record<string, IntegrationParams>;
}

// Lê e grava params.json. Operações síncronas: o Node é single-thread, então não há corrida entre leitura e gravação.
@Injectable()
export class ParamsStore {
  read(): ParamsFile {
    try {
      return JSON.parse(fs.readFileSync(PARAMS_FILE, 'utf8')) as ParamsFile;
    } catch (e: any) {
      if (e?.code === 'ENOENT') return {};
      throw e;
    }
  }

  write(params: ParamsFile): void {
    fs.mkdirSync(path.dirname(PARAMS_FILE), { recursive: true });
    // Grava em arquivo temporário e troca, para não deixar um JSON pela metade se o serviço cair.
    const tmp = `${PARAMS_FILE}.tmp`;
    fs.writeFileSync(tmp, JSON.stringify(params, null, 2), 'utf8');
    fs.renameSync(tmp, PARAMS_FILE);
  }
}
