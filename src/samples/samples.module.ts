import { Module } from '@nestjs/common';
import { SamplesController } from './samples.controller';
import { SamplesRepository } from './samples.repository';
import { SamplesResolver } from './samples.resolver';
import { SamplesService } from './samples.service';

/**
 * Agrupa todo lo relacionado con muestras (API REST y API GraphQL).
 */
@Module({
  controllers: [SamplesController],
  providers: [SamplesService, SamplesRepository, SamplesResolver],
  exports: [SamplesService],
})
export class SamplesModule {}
