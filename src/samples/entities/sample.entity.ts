import { Field, ID, ObjectType } from '@nestjs/graphql';
import { ApiProperty } from '@nestjs/swagger';
import { SampleProperty } from '../enums/sample-property.enum';
import { SampleSector } from '../enums/sample-sector.enum';
import { SampleStatus } from '../enums/sample-status.enum';

/** Forma de una muestra tal como se guarda y se devuelve en la API. */
@ObjectType({
  description:
    'Muestra geológica o anomalía biológica catalogada en la base científica.',
})
export class Sample {
  /** Identificador unico de la muestra. */
  @Field(() => ID, { description: 'Identificador único de la muestra.' })
  @ApiProperty({
    example: 'sample-001',
    description: 'Identificador unico de la muestra',
  })
  id: string;

  /** Titulo descriptivo de la muestra. */
  @Field(() => String, { description: 'Título descriptivo de la muestra.' })
  @ApiProperty({ example: 'Cristal de cuarzo azul' })
  title: string;

  /** Descripcion detallada de la muestra. */
  @Field(() => String, { description: 'Descripción detallada de la muestra.' })
  @ApiProperty({
    example: 'Formacion cristalina hallada en la pared del crater.',
  })
  description: string;

  /** Estado actual de la muestra. */
  @Field(() => SampleStatus, {
    description: 'Estado actual de la muestra en el catálogo.',
  })
  @ApiProperty({ enum: SampleStatus, example: SampleStatus.CATALOGED })
  status: SampleStatus;

  /** Propiedades detectadas en la muestra. */
  @Field(() => [SampleProperty], {
    description: 'Lista de propiedades detectadas en la muestra.',
  })
  @ApiProperty({
    enum: SampleProperty,
    isArray: true,
    example: [SampleProperty.CRYSTALLINE],
  })
  properties: SampleProperty[];

  /** Fecha y hora de recoleccion de la muestra. */
  @Field(() => Date, {
    description: 'Fecha y hora de recolección de la muestra.',
  })
  @ApiProperty({
    example: '2026-11-02T10:00:00.000Z',
    description: 'Fecha de recoleccion',
  })
  collectionDate: Date;

  /** Sector o bioma de exploracion donde se recolecto. */
  @Field(() => SampleSector, {
    description: 'Sector o bioma de exploración donde se recolectó la muestra.',
  })
  @ApiProperty({ enum: SampleSector, example: SampleSector.NORTH_CRATER })
  sector: SampleSector;
}
