import { BadRequestException, Controller, Get, Query } from '@nestjs/common';
import { LogFilesService, LogTipo } from '../common/logs/log-files.service';
import { RECEIVABLES_KEYS } from '../modules/receivables/receivables-sync.service';

const TIPOS: LogTipo[] = ['api', 'sem-cnpj', 'cnpj-duplicado'];

@Controller('api/logs')
export class LogsController {
  constructor(private readonly logs: LogFilesService) {}

  @Get()
  list(
    @Query('tipo') tipo: string,
    @Query('modulo') modulo: string | undefined,
    @Query('data') data: string | undefined,
    @Query('limite') limite: string | undefined,
    @Query('pagina') pagina: string | undefined,
  ) {
    if (!TIPOS.includes(tipo as LogTipo)) {
      throw new BadRequestException('tipo de log inválido');
    }
    if (tipo === 'api' && !RECEIVABLES_KEYS.includes(modulo ?? '')) {
      throw new BadRequestException('informe o módulo do log da API');
    }

    const dataFinal = data ?? this.logs.hoje();
    if (!/^\d{4}-\d{2}-\d{2}$/.test(dataFinal)) {
      throw new BadRequestException('data inválida (use AAAA-MM-DD)');
    }

    const lim = Math.min(Math.max(Number(limite ?? 100) || 100, 1), 500);
    const pag = Math.max(Number(pagina ?? 1) || 1, 1);

    return this.logs.read({
      tipo: tipo as LogTipo,
      modulo: modulo || undefined,
      data: dataFinal,
      limite: lim,
      pagina: pag,
    });
  }
}
