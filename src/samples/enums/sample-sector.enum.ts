import { registerEnumType } from '@nestjs/graphql';

/** Sectores o biomas del planeta donde se recolectan las muestras. */
export enum SampleSector {
  NORTH_CRATER = 'Cráter Norte',
  ALPHA_SUBSOIL = 'Subsuelo Alpha',
  ABYSSAL_ZONE = 'Zona Abisal',
}

registerEnumType(SampleSector, {
  name: 'SampleSector',
  description: 'Sector o bioma planetario donde se recolectó la muestra.',
});
