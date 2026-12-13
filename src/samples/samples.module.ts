import { SamplesResolver } from "./samples.resolver";
import { Module } from "@nestjs/common";
import { SamplesController } from "./samples.controller";
import { SamplesRepository } from "./samples.repository";
import { SamplesService } from "./samples.service";

/**
 * Agrupa todo lo relacionado con muestras.
 * Los controllers (REST) y resolvers (GraphQL) se agregarán en sus propias ramas.
 */
@Module({
  controllers: [SamplesController],
  providers: [SamplesService, SamplesRepository, SamplesResolver],
  exports: [SamplesService], // para que otros módulos puedan usar el service
})
export class SamplesModule {}