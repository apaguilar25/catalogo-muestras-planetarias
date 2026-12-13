import { InputType, PartialType } from '@nestjs/graphql';
import { CreateSampleInput } from './create-sample.input';

/**
 * Datos de entrada para modificar parcialmente una muestra mediante `updateSample`.
 * `PartialType` de `@nestjs/graphql` marca todos los campos como opcionales y conserva sus validaciones.
 */
@InputType({
  description:
    'Campos opcionales para editar parcialmente una muestra existente.',
})
export class UpdateSampleInput extends PartialType(CreateSampleInput) {}
