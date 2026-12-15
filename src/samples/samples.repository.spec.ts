import { Sample } from "./entities/sample.entity";
import { SampleProperty } from "./enums/sample-property.enum";
import { SampleSector } from "./enums/sample-sector.enum";
import { SampleStatus } from "./enums/sample-status.enum";
import { SamplesRepository } from "./samples.repository";

describe("SamplesRepository", () => {
  let samplesRepository: SamplesRepository;

  const newSample: Sample = {
    id: "sample-test",
    title: "Muestra de prueba",
    description: "Solo para pruebas",
    status: SampleStatus.QUARANTINED,
    properties: [SampleProperty.VOLATILE],
    collectionDate: new Date("2026-12-01T00:00:00Z"),
    sector: SampleSector.ALPHA_SUBSOIL,
  };

  // Antes de cada prueba: repository nuevo, asi cada prueba parte del seed original
  beforeEach(() => {
    samplesRepository = new SamplesRepository();
  });

  describe("findAll", () => {
    it("devuelve las muestras iniciales", async () => {
      const samples = await samplesRepository.findAll();

      expect(samples.length).toBeGreaterThan(0);
    });

    it("devuelve una copia: modificarla no afecta los datos guardados", async () => {
      const samplesCopy = await samplesRepository.findAll();
      samplesCopy.splice(0, samplesCopy.length); // vacia solo la copia

      const samplesAfter = await samplesRepository.findAll();

      expect(samplesAfter.length).toBeGreaterThan(0);
    });
  });

  describe("findById", () => {
    it("devuelve la muestra cuando el id existe", async () => {
      const [firstSample] = await samplesRepository.findAll();

      const foundSample = await samplesRepository.findById(firstSample.id);

      expect(foundSample).toEqual(firstSample);
    });

    it("devuelve undefined cuando el id no existe", async () => {
      const foundSample = await samplesRepository.findById("nope");

      expect(foundSample).toBeUndefined();
    });
  });

  describe("create", () => {
    it("agrega la muestra y se puede volver a encontrar", async () => {
      const samplesBefore = await samplesRepository.findAll();

      const createdSample = await samplesRepository.create(newSample);
      const samplesAfter = await samplesRepository.findAll();

      expect(createdSample).toEqual(newSample);
      expect(samplesAfter).toHaveLength(samplesBefore.length + 1);
      expect(await samplesRepository.findById("sample-test")).toEqual(newSample);
    });
  });

  describe("update", () => {
    it("cambia solo los campos indicados de la muestra buscada", async () => {
      const [firstSample] = await samplesRepository.findAll();

      await samplesRepository.update(firstSample.id, { title: "Titulo editado" });
      const updatedSample = await samplesRepository.findById(firstSample.id);

      expect(updatedSample?.title).toBe("Titulo editado");
      expect(updatedSample?.description).toBe(firstSample.description);
    });

    it("no modifica las demas muestras", async () => {
      const samplesBefore = await samplesRepository.findAll();
      const [firstSample] = samplesBefore;

      await samplesRepository.update(firstSample.id, { title: "Titulo editado" });
      const samplesAfter = await samplesRepository.findAll();

      const othersBefore = samplesBefore.filter((sample) => sample.id !== firstSample.id);
      const othersAfter = samplesAfter.filter((sample) => sample.id !== firstSample.id);
      expect(othersAfter).toEqual(othersBefore);
    });
  });

  describe("delete", () => {
    it("elimina solo la muestra indicada", async () => {
      const samplesBefore = await samplesRepository.findAll();
      const [firstSample] = samplesBefore;

      await samplesRepository.delete(firstSample.id);
      const samplesAfter = await samplesRepository.findAll();

      expect(samplesAfter).toHaveLength(samplesBefore.length - 1);
      expect(await samplesRepository.findById(firstSample.id)).toBeUndefined();
    });
  });
});