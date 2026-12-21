import { Injectable, Logger } from '@nestjs/common';
import { LogFilesService } from '../logs/log-files.service';

@Injectable()
export class ApiClientService {
  private readonly logger = new Logger('ApiClient');

  constructor(private readonly logs: LogFilesService) {}

  // SIMULATE_API=false envia de verdade. Qualquer outro valor (ou ausência) simula.
  async post(
    moduleKey: string,
    url: string,
    token: string,
    body: unknown,
  ): Promise<unknown> {
    if (process.env.SIMULATE_API !== 'false') {
      const simulated = { ok: true, simulado: true };
      this.logs.apiResponse(moduleKey, { status: 200, resposta: simulated });
      this.logger.log(`[${moduleKey}] envio simulado`);
      return simulated;
    }

    const res = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(body),
    });

    const text = await res.text();
    let parsed: unknown = text;
    try {
      parsed = JSON.parse(text);
    } catch {
      // resposta não-JSON é guardada como texto
    }

    // Log guarda somente a resposta, conforme decidido.
    this.logs.apiResponse(moduleKey, { status: res.status, resposta: parsed });

    if (!res.ok) {
      throw new Error(`API respondeu HTTP ${res.status}`);
    }
    return parsed;
  }
}
