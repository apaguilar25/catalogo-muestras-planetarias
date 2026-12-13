import { ApiProperty } from "@nestjs/swagger";
import { SampleProperty } from "../enums/sample-property.enum";
import { SampleSector } from "../enums/sample-sector.enum";
import { SampleStatus } from "../enums/sample-status.enum";

/** Forma de una muestra tal como se guarda y se devuelve en la API. */
export class Sample {
  /** Identificador unico de la muestra. */
  @ApiProperty({ example: "sample-001", description: "Identificador unico de la muestra" })
  id: string;

  /** Titulo descriptivo de la muestra. */
  @ApiProperty({ example: "Cristal de cuarzo azul" })
  title: string;

  /** Descripcion detallada de la muestra. */
  @ApiProperty({ example: "Formacion cristalina hallada en la pared del crater." })
  description: string;

  /** Estado actual de la muestra. */
  @ApiProperty({ enum: SampleStatus, example: SampleStatus.CATALOGED })
  status: SampleStatus;

  /** Propiedades detectadas en la muestra. */
  @ApiProperty({ enum: SampleProperty, isArray: true, example: [SampleProperty.CRYSTALLINE] })
  properties: SampleProperty[];

  /** Fecha y hora de recoleccion de la muestra. */
  @ApiProperty({ example: "2026-11-02T10:00:00.000Z", description: "Fecha de recoleccion" })
  collectionDate: Date;

  /** Sector o bioma de exploracion donde se recolecto. */
  @ApiProperty({ enum: SampleSector, example: SampleSector.NORTH_CRATER })
  sector: SampleSector;
}