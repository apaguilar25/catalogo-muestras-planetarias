import { Injectable, Logger, NotFoundException } from "@nestjs/common";
import { randomUUID } from "crypto";
import { CreateSampleDto } from "./dto/create-sample.dto";
import { UpdateSampleDto } from "./dto/update-sample.dto";
import { Sample } from "./entities/sample.entity";
import { SamplesRepository } from "./samples.repository";

/**
 * Lógica de negocio de las muestras.
 * La usan tanto el controller REST como el resolver GraphQL; no conoce req ni res.
 */
@Injectable()
export class SamplesService {
  private readonly logger = new Logger(SamplesService.name);

  // Nest inyecta el repository automáticamente (inyección de dependencias)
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
   * @param sampleId Identificador único de la muestra.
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
   * Reemplaza una muestra completa (PUT).
   * @param sampleId Identificador de la muestra.
   * @param createSampleDto Todos los campos de la muestra (validados como obligatorios).
   * @returns La muestra actualizada.
   */
  async updateSample(sampleId: string, createSampleDto: CreateSampleDto): Promise<Sample> {
    return this.applyChanges(sampleId, createSampleDto);
  }

  /**
   * Modifica solo algunos campos de una muestra (PATCH).
   * @param sampleId Identificador de la muestra.
   * @param updateSampleDto Campos a cambiar (todos opcionales).
   * @returns La muestra actualizada.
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
    await this.getSampleById(sampleId); // si no existe, lanza el 404 aquí
    await this.samplesRepository.delete(sampleId);
    this.logger.log(`Muestra eliminada: ${sampleId}`);
  }

  /**
   * Lógica común de PUT y PATCH: verifica que exista, aplica los cambios y devuelve la muestra.
   * La diferencia entre PUT y PATCH está en la validación del DTO (todos los campos u opcionales).
   */
  private async applyChanges(sampleId: string, changesDto: UpdateSampleDto): Promise<Sample> {
    await this.getSampleById(sampleId);
    await this.samplesRepository.update(sampleId, this.toSampleChanges(changesDto));
    this.logger.log(`Muestra actualizada: ${sampleId}`);
    return this.getSampleById(sampleId);
  }

  /** Convierte los cambios del DTO al formato de la entity (la fecha de texto pasa a Date). */
  private toSampleChanges(changesDto: UpdateSampleDto): Partial<Sample> {
    const { collectionDate, ...otherFields } = changesDto;
    // Solo convierte la fecha si vino en la petición
    return collectionDate
      ? { ...otherFields, collectionDate: new Date(collectionDate) }
      : otherFields;
  }
}