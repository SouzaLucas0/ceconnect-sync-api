import { BadRequestException } from '@nestjs/common';
import { cronValido } from '../modules/receivables/scheduler.service';
import { RECEIVABLES_KEYS } from '../modules/receivables/receivables-sync.service';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function validarChave(chave: string): void {
  if (!RECEIVABLES_KEYS.includes(chave)) {
    throw new BadRequestException(`integração desconhecida: ${chave}`);
  }
}

export function validarFirebird(body: any) {
  const host = typeof body?.host === 'string' ? body.host.trim() : '';
  const database = typeof body?.database === 'string' ? body.database.trim() : '';
  const user = typeof body?.user === 'string' ? body.user.trim() : '';
  const port = body?.port === undefined || body?.port === '' ? 3050 : Number(body.port);
  const password = typeof body?.password === 'string' && body.password !== '' ? body.password : undefined;

  if (!host) throw new BadRequestException('informe o servidor do Firebird');
  if (!database) throw new BadRequestException('informe o caminho do banco');
  if (!user) throw new BadRequestException('informe o usuário do banco');
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new BadRequestException('porta inválida');
  }
  return { host, port, database, user, password };
}

export function validarIntegracao(body: any) {
  const credentialId =
    body?.credentialId === null || body?.credentialId === undefined || body?.credentialId === ''
      ? null
      : String(body.credentialId).trim();

  if (credentialId !== null && !UUID.test(credentialId)) {
    throw new BadRequestException('id da credencial inválido');
  }
  if (typeof body?.enabled !== 'boolean') {
    throw new BadRequestException('informe se a integração está habilitada');
  }
  if (!Array.isArray(body?.schedules) || !body.schedules.every((s: unknown) => typeof s === 'string')) {
    throw new BadRequestException('horários inválidos');
  }
  const schedules = body.schedules.map((s: string) => s.trim()).filter((s: string) => s !== '');
  for (const expr of schedules) {
    if (!cronValido(expr)) {
      throw new BadRequestException(`horário inválido: ${expr}`);
    }
  }
  const empresa = typeof body?.empresa === 'string' ? body.empresa.trim() : '';
  if (!/^\d{2}$/.test(empresa)) {
    throw new BadRequestException('a empresa deve ter 2 dígitos');
  }
  return { credentialId, enabled: body.enabled, schedules, empresa };
}
