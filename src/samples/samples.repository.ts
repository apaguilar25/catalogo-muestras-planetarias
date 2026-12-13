import { Injectable } from "@nestjs/common";
import { Sample } from "./entities/sample.entity";
import { SampleProperty } from "./enums/sample-property.enum";
import { SampleSector } from "./enums/sample-sector.enum";
import { SampleStatus } from "./enums/sample-status.enum";

/** Muestras de ejemplo con las que arranca el servidor (seed en memoria). */
const INITIAL_SAMPLES: Sample[] = [
  {
    id: "sample-001",
    title: "Cristal de cuarzo azul",
    description: "Formación cristalina hallada en la pared del cráter.",
    status: SampleStatus.CATALOGED,
    properties: [SampleProperty.CRYSTALLINE],
    collectionDate: new Date("2026-11-02T10:00:00Z"),
    sector: SampleSector.NORTH_CRATER,
  },
  {
    id: "sample-002",
    title: "Hongo bioluminiscente",
    description: "Organismo que emite luz y reacciona al calor.",
    status: SampleStatus.QUARANTINED,
    properties: [SampleProperty.ORGANIC, SampleProperty.VOLATILE],
    collectionDate: new Date("2026-11-10T15:30:00Z"),
    sector: SampleSector.ABYSSAL_ZONE,
  },
  {
    id: "sample-003",
    title: "Roca de uranio nativo",
    description: "Fragmento con alta emisión de radiación.",
    status: SampleStatus.SCANNING,
    properties: [SampleProperty.RADIOACTIVE, SampleProperty.CRYSTALLINE],
    collectionDate: new Date("2026-11-18T08:45:00Z"),
    sector: SampleSector.ALPHA_SUBSOIL,
  },
];

/**
 * DAO en memoria: es la única clase que toca los datos directamente.
 * Si luego hubiese una base de datos, solo cambiaría este archivo.
 * Los métodos son async para imitar el acceso a una base de datos real.
 */
@Injectable()
export class SamplesRepository {
  // Copia del seed para no modificar la constante original
  private samples: Sample[] = [...INITIAL_SAMPLES];

  /**
   * Devuelve todas las muestras.
   * @returns Copia del arreglo de muestras.
   */
  async findAll(): Promise<Sample[]> {
    return [...this.samples];
  }

  /**
   * Busca una muestra por su identificador.
   * @param sampleId Identificador único de la muestra.
   * @returns La muestra encontrada o undefined si no existe.
   */
  async findById(sampleId: string): Promise<Sample | undefined> {
    // filter deja solo la coincidencia; [0] toma el primer (y único) elemento
    return this.samples.filter((sample) => sample.id === sampleId)[0];
  }

  /**
   * Agrega una muestra nueva.
   * @param newSample Muestra ya armada (con id) que se va a guardar.
   * @returns La muestra guardada.
   */
  async create(newSample: Sample): Promise<Sample> {
    // Spread: crea un arreglo nuevo en vez de modificar el existente
    this.samples = [...this.samples, newSample];
    return newSample;
  }

  /**
   * Aplica cambios a una muestra existente.
   * @param sampleId Identificador de la muestra a modificar.
   * @param changes Campos nuevos; los que no vengan se conservan.
   */
  async update(sampleId: string, changes: Partial<Sample>): Promise<void> {
    // map devuelve un arreglo del mismo tamaño: solo cambia la muestra buscada
    this.samples = this.samples.map((sample) =>
      sample.id === sampleId ? { ...sample, ...changes } : sample,
    );
  }

  /**
   * Elimina una muestra.
   * @param sampleId Identificador de la muestra a eliminar.
   */
  async delete(sampleId: string): Promise<void> {
    // filter deja todas las muestras menos la que se quiere borrar
    this.samples = this.samples.filter((sample) => sample.id !== sampleId);
  }
}