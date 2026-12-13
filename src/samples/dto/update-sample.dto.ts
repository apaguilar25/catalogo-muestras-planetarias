import { PartialType } from "@nestjs/mapped-types";
import { CreateSampleDto } from "./create-sample.dto";

/**
 * Datos para modificar parcialmente (PATCH) una muestra.
 * PartialType copia CreateSampleDto con todos los campos opcionales y conserva sus validaciones.
 */
export class UpdateSampleDto extends PartialType(CreateSampleDto) {}