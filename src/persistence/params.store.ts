import { Injectable } from '@nestjs/common';
import * as fs from 'fs';
import * as path from 'path';

// Pasta de dados do serviço. Logs, params.json e status.json ficam aqui.
export const DATA_DIR = process.env.CEC_DATA_DIR ?? 'C:\\ProgramData\\CEConnect\\data';
export const PARAMS_FILE = process.env.CEC_PARAMS_FILE ?? path.join(DATA_DIR, 'params.json');
export const STATUS_FILE = process.env.CEC_STATUS_FILE ?? path.join(DATA_DIR, 'status.json');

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

export interface LastRunEntry {
  finishedAt: string;
  ok: boolean;
  mensagem: string | null;
}

export type StatusFile = Record<string, LastRunEntry>;

// Lê e grava os arquivos JSON. Operações síncronas: o Node é single-thread, então não há corrida entre leitura e gravação.
@Injectable()
export class ParamsStore {
  read(): ParamsFile {
    return this.lerJson<ParamsFile>(PARAMS_FILE);
  }

  write(params: ParamsFile): void {
    this.gravarJson(PARAMS_FILE, params);
  }

  readStatus(): StatusFile {
    return this.lerJson<StatusFile>(STATUS_FILE);
  }

  writeStatus(status: StatusFile): void {
    this.gravarJson(STATUS_FILE, status);
  }

  private lerJson<T>(arquivo: string): T {
    try {
      return JSON.parse(fs.readFileSync(arquivo, 'utf8')) as T;
    } catch (e: any) {
      if (e?.code === 'ENOENT') return {} as T;
      throw e;
    }
  }

  private gravarJson(arquivo: string, dados: unknown): void {
    fs.mkdirSync(path.dirname(arquivo), { recursive: true });
    // Grava em arquivo temporário e troca, para não deixar um JSON pela metade se o serviço cair.
    const tmp = `${arquivo}.tmp`;
    fs.writeFileSync(tmp, JSON.stringify(dados, null, 2), 'utf8');
    fs.renameSync(tmp, arquivo);
  }
}
