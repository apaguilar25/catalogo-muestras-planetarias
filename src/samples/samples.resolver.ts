import { Args, ID, Mutation, Query, Resolver } from '@nestjs/graphql';
import { CreateSampleInput } from './dto/create-sample.input';
import { UpdateSampleInput } from './dto/update-sample.input';
import { Sample } from './entities/sample.entity';
import { SamplesService } from './samples.service';

/**
 * Resolver GraphQL para consultar, crear, actualizar y eliminar muestras planetarias.
 * Reutiliza la lógica de negocio de {@link SamplesService}, compartida con la API REST.
 */
@Resolver(() => Sample)
export class SamplesResolver {
  constructor(private readonly samplesService: SamplesService) {}

  /**
   * Obtiene el listado completo de muestras registradas en el catálogo.
   * @returns Arreglo con todas las muestras existentes.
   */
  @Query(() => [Sample], {
    name: 'samples',
    description: 'Lista todas las muestras registradas en el catálogo.',
  })
  async getAllSamples(): Promise<Sample[]> {
    return this.samplesService.getAllSamples();
  }

  /**
   * Busca una muestra específica por su identificador único.
   * @param sampleId Identificador único de la muestra a consultar.
   * @returns La muestra encontrada.
   * @throws NotFoundException si no existe una muestra con el identificador indicado.
   */
  @Query(() => Sample, {
    name: 'sample',
    description:
      'Obtiene una muestra específica a partir de su identificador único.',
  })
  async getSampleById(
    @Args('id', {
      type: () => ID,
      description: 'Identificador único de la muestra.',
    })
    sampleId: string,
  ): Promise<Sample> {
    return this.samplesService.getSampleById(sampleId);
  }

  /**
   * Crea y registra una nueva muestra en el catálogo.
   * @param createSampleInput Datos validados de la nueva muestra.
   * @returns La muestra recién creada con su identificador generado.
   */
  @Mutation(() => Sample, {
    name: 'createSample',
    description: 'Registra una nueva muestra planetaria en el catálogo.',
  })
  async createSample(
    @Args('input', { description: 'Datos de la nueva muestra a crear.' })
    createSampleInput: CreateSampleInput,
  ): Promise<Sample> {
    return this.samplesService.createSample(createSampleInput);
  }

  /**
   * Modifica parcialmente una muestra existente aplicando solo los campos enviados.
   * Delega la operación en {@link SamplesService.patchSample}.
   * @param sampleId Identificador único de la muestra a modificar.
   * @param updateSampleInput Campos opcionales a actualizar.
   * @returns La muestra con los cambios aplicados.
   * @throws NotFoundException si no existe una muestra con el identificador indicado.
   */
  @Mutation(() => Sample, {
    name: 'updateSample',
    description:
      'Modifica parcialmente los campos indicados de una muestra existente.',
  })
  async updateSample(
    @Args('id', {
      type: () => ID,
      description: 'Identificador único de la muestra a editar.',
    })
    sampleId: string,
    @Args('input', {
      description: 'Campos opcionales a actualizar en la muestra.',
    })
    updateSampleInput: UpdateSampleInput,
  ): Promise<Sample> {
    return this.samplesService.patchSample(sampleId, updateSampleInput);
  }

  /**
   * Elimina una muestra del catálogo a partir de su identificador único.
   * @param sampleId Identificador único de la muestra a eliminar.
   * @returns `true` cuando la eliminación se completa correctamente.
   * @throws NotFoundException si no existe una muestra con el identificador indicado.
   */
  @Mutation(() => Boolean, {
    name: 'deleteSample',
    description:
      'Elimina una muestra del catálogo y devuelve true si la operación fue exitosa.',
  })
  async deleteSample(
    @Args('id', {
      type: () => ID,
      description: 'Identificador único de la muestra a eliminar.',
    })
    sampleId: string,
  ): Promise<boolean> {
    await this.samplesService.deleteSample(sampleId);
    return true;
  }
}
