import { Injectable, Logger, NotFoundException } from "@nestjs/common";
import { randomUUID } from "crypto";
import { CreateSampleDto } from "./dto/create-sample.dto";
import { UpdateSampleDto } from "./dto/update-sample.dto";
import { Sample } from "./entities/sample.entity";
import { SamplesRepository } from "./samples.repository";

/**
 * Logica de negocio de las muestras.
 * La usan tanto el controller REST como el resolver GraphQL; no conoce req ni res.
 */
@Injectable()
export class SamplesService {
  private readonly logger = new Logger(SamplesService.name);

  // Nest inyecta el repository automaticamente (inyeccion de dependencias)
  constructor(private readonly samplesRepository: SamplesRepository) {}

  /**
   * Obtiene todas las muestras.
   * @returns Arreglo con todas las muestras.
   */
  async getAllSamples(): Promise<Sample[]> {
    const samples = await this.samplesRepository.findAll();
    this.logger.log(`Consulta de muestras: ${samples.length} registros`);
    return samples;
  }

  /**
   * Obtiene una muestra por su id.
   * @param sampleId Identificador unico de la muestra.
   * @returns La muestra encontrada.
   * @throws NotFoundException si no existe (se traduce a 404).
   */
  async getSampleById(sampleId: string): Promise<Sample> {
    const foundSample = await this.samplesRepository.findById(sampleId);
    // if solo para evaluar el dato que ya obtuvo el repository
    if (!foundSample) {
      this.logger.warn(`Muestra no encontrada: ${sampleId}`);
      throw new NotFoundException(`No existe la muestra con id ${sampleId}`);
    }
    return foundSample;
  }

  /**
   * Crea una muestra nueva.
   * @param createSampleDto Datos ya validados de la muestra.
   * @returns La muestra creada, con su id generado.
   */
  async createSample(createSampleDto: CreateSampleDto): Promise<Sample> {
    const newSample: Sample = {
      id: randomUUID(), // el id lo genera el servidor, no el cliente
      ...createSampleDto,
      // El DTO trae la fecha como texto; la entity la guarda como Date
      collectionDate: new Date(createSampleDto.collectionDate),
    };
    const createdSample = await this.samplesRepository.create(newSample);
    this.logger.log(`Muestra creada: ${createdSample.id}`);
    return createdSample;
  }

  /**
   * Actualiza una muestra enviando todos sus campos editables (PUT).
   * El DTO obliga a enviar todos los campos, asi que el resultado equivale a un
   * reemplazo completo de los datos editables; el id se conserva.
   * Internamente aplica los cambios sobre la muestra existente (ver applyChanges).
   * @param sampleId Identificador de la muestra.
   * @param createSampleDto Todos los campos de la muestra (validados como obligatorios).
   * @returns La muestra actualizada.
   * @throws NotFoundException si no existe.
   */
  async updateSample(sampleId: string, createSampleDto: CreateSampleDto): Promise<Sample> {
    return this.applyChanges(sampleId, createSampleDto);
  }

  /**
   * Modifica solo algunos campos de una muestra (PATCH).
   * @param sampleId Identificador de la muestra.
   * @param updateSampleDto Campos a cambiar (todos opcionales).
   * @returns La muestra actualizada.
   * @throws NotFoundException si no existe.
   */
  async patchSample(sampleId: string, updateSampleDto: UpdateSampleDto): Promise<Sample> {
    return this.applyChanges(sampleId, updateSampleDto);
  }

  /**
   * Elimina una muestra.
   * @param sampleId Identificador de la muestra.
   * @throws NotFoundException si no existe.
   */
  async deleteSample(sampleId: string): Promise<void> {
    await this.getSampleById(sampleId); // si no existe, lanza el 404 aqui
    await this.samplesRepository.delete(sampleId);
    this.logger.log(`Muestra eliminada: ${sampleId}`);
  }

  /**
   * Logica comun de PUT y PATCH: verifica que la muestra exista, aplica los cambios
   * y devuelve la muestra ya actualizada. La diferencia entre PUT y PATCH esta en la
   * validacion del DTO (campos obligatorios u opcionales), no en este metodo.
   * @param sampleId Identificador de la muestra.
   * @param changesDto Campos a modificar.
   * @returns La muestra actualizada.
   * @throws NotFoundException si no existe.
   */
  private async applyChanges(sampleId: string, changesDto: UpdateSampleDto): Promise<Sample> {
    await this.getSampleById(sampleId);
    await this.samplesRepository.update(sampleId, this.toSampleChanges(changesDto));
    this.logger.log(`Muestra actualizada: ${sampleId}`);
    return this.getSampleById(sampleId);
  }

  /**
   * Convierte los cambios del DTO al formato de la entity (la fecha de texto pasa a Date).
   * @param changesDto Cambios recibidos en la peticion.
   * @returns Cambios listos para enviar al repository.
   */
  private toSampleChanges(changesDto: UpdateSampleDto): Partial<Sample> {
    const { collectionDate, ...otherFields } = changesDto;
    // Solo convierte la fecha si vino en la peticion
    return collectionDate
      ? { ...otherFields, collectionDate: new Date(collectionDate) }
      : otherFields;
  }
}