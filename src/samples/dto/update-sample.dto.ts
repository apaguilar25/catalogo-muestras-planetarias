import { PartialType } from "@nestjs/swagger";
import { CreateSampleDto } from "./create-sample.dto";

/**
 * Datos para modificar parcialmente (PATCH) una muestra.
 * PartialType copia CreateSampleDto con todos los campos opcionales y conserva sus
 * validaciones. Se importa de @nestjs/swagger (no de mapped-types) para que Swagger
 * tambien vea los campos y su documentacion.
 */
export class UpdateSampleDto extends PartialType(CreateSampleDto) {}