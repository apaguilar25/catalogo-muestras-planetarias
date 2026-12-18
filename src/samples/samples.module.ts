import { SamplesResolver } from "./samples.resolver";
import { Module } from "@nestjs/common";
import { SamplesController } from "./samples.controller";
import { SamplesRepository } from "./samples.repository";
import { SamplesService } from "./samples.service";

/**
 * Agrupa todo lo relacionado con muestras: API REST (controller), API GraphQL (resolver),
 * logica de negocio (service) y acceso a datos (repository).
 */
@Module({
  controllers: [SamplesController],
  providers: [SamplesService, SamplesRepository, SamplesResolver],
  exports: [SamplesService], // para que otros módulos puedan usar el service
})
export class SamplesModule {}