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
 * Datos que llegan en una petición para crear (POST) o reemplazar (PUT) una muestra.
 * Es una "caja" sin lógica: el ValidationPipe revisa los decoradores antes de llegar al controller.
 */
export class CreateSampleDto {
  @IsString()
  @IsNotEmpty()
  title: string;

  @IsString()
  @IsNotEmpty()
  description: string;

  @IsEnum(SampleStatus) // solo acepta uno de los 4 estados
  status: SampleStatus;

  @IsArray()
  @ArrayUnique() // sin propiedades repetidas
  @IsEnum(SampleProperty, { each: true }) // each: valida cada elemento del arreglo
  properties: SampleProperty[];

  @IsDateString() // llega como texto ISO, el service lo convierte a Date
  collectionDate: string;

  @IsEnum(SampleSector)
  sector: SampleSector;
}