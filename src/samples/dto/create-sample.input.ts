import { Field, InputType } from '@nestjs/graphql';
import {
  ArrayUnique,
  IsArray,
  IsDateString,
  IsEnum,
  IsNotEmpty,
  IsString,
} from 'class-validator';
import { SampleProperty } from '../enums/sample-property.enum';
import { SampleSector } from '../enums/sample-sector.enum';
import { SampleStatus } from '../enums/sample-status.enum';

/**
 * Datos de entrada para crear una muestra mediante la mutación GraphQL `createSample`.
 * Mantiene las mismas reglas de validación que el DTO REST.
 */
@InputType({
  description: 'Datos requeridos para registrar una nueva muestra.',
})
export class CreateSampleInput {
  @Field(() => String, { description: 'Título descriptivo de la muestra.' })
  @IsString()
  @IsNotEmpty()
  title: string;

  @Field(() => String, { description: 'Descripción detallada de la muestra.' })
  @IsString()
  @IsNotEmpty()
  description: string;

  @Field(() => SampleStatus, { description: 'Estado actual de la muestra.' })
  @IsEnum(SampleStatus)
  status: SampleStatus;

  @Field(() => [SampleProperty], {
    description:
      'Propiedades detectadas en la muestra (sin valores repetidos).',
  })
  @IsArray()
  @ArrayUnique()
  @IsEnum(SampleProperty, { each: true })
  properties: SampleProperty[];

  @Field(() => String, {
    description:
      'Fecha y hora de recolección en formato ISO 8601 (ej. 2026-12-01T00:00:00Z).',
  })
  @IsDateString()
  collectionDate: string;

  @Field(() => SampleSector, {
    description: 'Sector o bioma planetario donde se recolectó la muestra.',
  })
  @IsEnum(SampleSector)
  sector: SampleSector;
}
