import { Module } from '@nestjs/common';
import { FirebirdService } from './firebird/firebird.service';
import { CredentialsService } from './validator/credentials.service';
import { ApiClientService } from './http/api-client.service';
import { LogFilesService } from './logs/log-files.service';

@Module({
  providers: [FirebirdService, CredentialsService, ApiClientService, LogFilesService],
  exports: [FirebirdService, CredentialsService, ApiClientService, LogFilesService],
})
export class CommonModule {}
