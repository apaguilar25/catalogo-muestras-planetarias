import { ApiProperty } from "@nestjs/swagger";
import {
  ArrayUnique,
  IsArray,
  IsDateString,
  IsEnum,
  IsNotEmpty,
  IsString,
} from "class-validator";
import { SampleProperty } from "../enums/sample-property.enum";
import { SampleSector } from "../enums/sample-sector.enum";
import { SampleStatus } from "../enums/sample-status.enum";

/**
 * Datos que llegan en una peticion para crear (POST) o reemplazar (PUT) una muestra.
 * Es una "caja" sin logica: el ValidationPipe revisa los decoradores de class-validator
 * antes de llegar al controller, y Swagger lee los @ApiProperty para documentar.
 */
export class CreateSampleDto {
  @ApiProperty({ example: "Hongo bioluminiscente" })
  @IsString()
  @IsNotEmpty()
  title: string;

  @ApiProperty({ example: "Organismo que emite luz y reacciona al calor." })
  @IsString()
  @IsNotEmpty()
  description: string;

  @ApiProperty({ enum: SampleStatus, example: SampleStatus.SCANNING })
  @IsEnum(SampleStatus) // solo acepta uno de los 4 estados
  status: SampleStatus;

  @ApiProperty({ enum: SampleProperty, isArray: true, example: [SampleProperty.ORGANIC] })
  @IsArray()
  @ArrayUnique() // sin propiedades repetidas
  @IsEnum(SampleProperty, { each: true }) // each: valida cada elemento del arreglo
  properties: SampleProperty[];

  @ApiProperty({ example: "2026-12-01T00:00:00Z", description: "Fecha ISO 8601" })
  @IsDateString() // llega como texto ISO, el service lo convierte a Date
  collectionDate: string;

  @ApiProperty({ enum: SampleSector, example: SampleSector.ABYSSAL_ZONE })
  @IsEnum(SampleSector)
  sector: SampleSector;
}