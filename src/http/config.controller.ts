import {
  BadGatewayException,
  BadRequestException,
  Body,
  Controller,
  Get,
  HttpCode,
  Post,
  Put,
} from '@nestjs/common';
import { FirebirdService } from '../common/firebird/firebird.service';
import { SettingsRepository } from '../persistence/settings.repository';
import { validarFirebird } from './validation';

@Controller('api/config')
export class ConfigController {
  constructor(
    private readonly settings: SettingsRepository,
    private readonly firebird: FirebirdService,
  ) {}

  @Get('firebird')
  async getFirebird() {
    return (await this.settings.getFirebirdPublic()) ?? null;
  }

  @Put('firebird')
  async saveFirebird(@Body() body: any) {
    const dados = validarFirebird(body);
    try {
      await this.settings.saveFirebird(dados);
    } catch (err) {
      throw new BadRequestException((err as Error).message);
    }
    return { ok: true };
  }

  @Post('firebird/teste')
  @HttpCode(200)
  async testFirebird() {
    try {
      await this.firebird.query('SELECT 1 AS OK FROM RDB$DATABASE', []);
      return { ok: true };
    } catch (err) {
      throw new BadGatewayException(`falha ao conectar: ${(err as Error).message}`);
    }
  }
}
