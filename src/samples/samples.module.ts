import { Module } from "@nestjs/common";
import { SamplesRepository } from "./samples.repository";
import { SamplesService } from "./samples.service";

/**
 * Agrupa todo lo relacionado con muestras.
 * Los controllers (REST) y resolvers (GraphQL) se agregarán en sus propias ramas.
 */
@Module({
  providers: [SamplesService, SamplesRepository],
  exports: [SamplesService], // para que otros módulos puedan usar el service
})
export class SamplesModule {}