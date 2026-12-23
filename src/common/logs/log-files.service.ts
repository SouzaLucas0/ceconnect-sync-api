import { Injectable } from '@nestjs/common';
import * as fs from 'fs';
import * as path from 'path';

// Em produção: C:\ProgramData\CEConnect\data. Em desenvolvimento, defina CEC_DATA_DIR.
const DATA_DIR = process.env.CEC_DATA_DIR ?? 'C:\\ProgramData\\CEConnect\\data';
export const LOG_DIR = path.join(DATA_DIR, 'logs');

export type LogTipo = 'api' | 'sem-cnpj' | 'cnpj-duplicado';

export interface LogPage {
  total: number;
  itens: Record<string, unknown>[];
}

@Injectable()
export class LogFilesService {
  constructor() {
    fs.mkdirSync(LOG_DIR, { recursive: true });
  }

  // Log das respostas da API, um arquivo por módulo e por dia.
  apiResponse(moduleKey: string, entry: Record<string, unknown>): void {
    this.write(`api-${moduleKey}-${this.hoje()}.log`, entry);
  }

  // Log específico para registros deixados de fora ou com CNPJ repetido.
  specific(kind: Exclude<LogTipo, 'api'>, entry: Record<string, unknown>): void {
    this.write(`${kind}-${this.hoje()}.log`, entry);
  }

  // Leitura paginada, do mais recente para o mais antigo.
  read(opts: {
    tipo: LogTipo;
    modulo?: string;
    data: string;
    limite: number;
    pagina: number;
  }): LogPage {
    const arquivo =
      opts.tipo === 'api'
        ? `api-${opts.modulo}-${opts.data}.log`
        : `${opts.tipo}-${opts.data}.log`;
    const caminho = path.join(LOG_DIR, arquivo);
    if (!fs.existsSync(caminho)) return { total: 0, itens: [] };

    let linhas = fs
      .readFileSync(caminho, 'utf8')
      .split('\n')
      .filter((l) => l.trim() !== '')
      .map((l) => {
        try {
          return JSON.parse(l) as Record<string, unknown>;
        } catch {
          return { erro: 'linha inválida' };
        }
      })
      .reverse();

    if (opts.tipo !== 'api' && opts.modulo) {
      linhas = linhas.filter((l) => l.modulo === opts.modulo);
    }

    const inicio = (opts.pagina - 1) * opts.limite;
    return { total: linhas.length, itens: linhas.slice(inicio, inicio + opts.limite) };
  }

  hoje(): string {
    const d = new Date();
    const pad = (n: number) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  }

  private write(arquivo: string, entry: Record<string, unknown>): void {
    const linha = JSON.stringify({ quando: new Date().toISOString(), ...entry });
    fs.appendFileSync(path.join(LOG_DIR, arquivo), linha + '\n', 'utf8');
  }
}
