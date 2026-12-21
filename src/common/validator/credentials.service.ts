import { Injectable, Logger } from '@nestjs/common';

export interface Credential {
  id: string;
  url: string;
  token: string;
  updatedAt?: string;
}

const VALIDATOR_BASE_URL =
  process.env.VALIDATOR_URL ?? 'https://ceconnect-validator-ouxh.onrender.com';
const MAX_ATTEMPTS = 3;
const TIMEOUT_MS = 60_000; // o plano gratuito do Render pode demorar a acordar

@Injectable()
export class CredentialsService {
  private readonly logger = new Logger('Credentials');

  // Busca url e token no validador a cada execução. O token nunca é logado.
  async fetchCredential(id: string): Promise<Credential> {
    let lastError: unknown;

    for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
      try {
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
        const res = await fetch(
          `${VALIDATOR_BASE_URL}/credentials/${encodeURIComponent(id)}`,
          { signal: controller.signal },
        );
        clearTimeout(timer);

        if (!res.ok) {
          throw new Error(`validador respondeu HTTP ${res.status}`);
        }

        const data = (await res.json()) as Credential;
        if (!data.url || !data.token) {
          throw new Error('resposta do validador sem url ou token');
        }
        return data;
      } catch (err) {
        lastError = err;
        this.logger.warn(
          `tentativa ${attempt} de ${MAX_ATTEMPTS} ao validador falhou: ${(err as Error).message}`,
        );
        if (attempt < MAX_ATTEMPTS) {
          await new Promise((r) => setTimeout(r, 5_000 * attempt));
        }
      }
    }

    throw new Error(
      `não foi possível obter a credencial ${id}: ${(lastError as Error).message}`,
    );
  }
}
