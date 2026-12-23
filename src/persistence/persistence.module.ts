import { Global, Module } from '@nestjs/common';
import { ParamsStore } from './params.store';
import { SettingsRepository } from './settings.repository';

@Global()
@Module({
  providers: [ParamsStore, SettingsRepository],
  exports: [SettingsRepository, ParamsStore],
})
export class PersistenceModule {}
