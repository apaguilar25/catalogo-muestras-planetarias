import { Logger, NotFoundException } from "@nestjs/common";
import { CreateSampleDto } from "./dto/create-sample.dto";
import { Sample } from "./entities/sample.entity";
import { SampleProperty } from "./enums/sample-property.enum";
import { SampleSector } from "./enums/sample-sector.enum";
import { SampleStatus } from "./enums/sample-status.enum";
import { SamplesRepository } from "./samples.repository";
import { SamplesService } from "./samples.service";

describe("SamplesService", () => {
  // Repository falso: cada metodo es una funcion espia que controlamos en cada prueba
  const samplesRepositoryMock = {
    findAll: jest.fn(),
    findById: jest.fn(),
    create: jest.fn(),
    update: jest.fn(),
    delete: jest.fn(),
  };
  let samplesService: SamplesService;

  const existingSample: Sample = {
    id: "sample-001",
    title: "Cristal de cuarzo azul",
    description: "Formacion cristalina",
    status: SampleStatus.CATALOGED,
    properties: [SampleProperty.CRYSTALLINE],
    collectionDate: new Date("2026-11-02T10:00:00Z"),
    sector: SampleSector.NORTH_CRATER,
  };

  const validDto: CreateSampleDto = {
    title: "Hongo bioluminiscente",
    description: "Organismo que emite luz",
    status: SampleStatus.SCANNING,
    properties: [SampleProperty.ORGANIC],
    collectionDate: "2026-12-01T00:00:00Z",
    sector: SampleSector.ABYSSAL_ZONE,
  };

  // Una sola vez: apaga los logs para que no ensucien la salida de las pruebas
  beforeAll(() => {
    Logger.overrideLogger(false);
  });

  // Antes de cada prueba: service nuevo conectado al repository falso
  beforeEach(() => {
    samplesService = new SamplesService(samplesRepositoryMock as unknown as SamplesRepository);
  });

  // Despues de cada prueba: borra lo programado en los mocks para que no se contaminen entre si
  afterEach(() => {
    jest.resetAllMocks();
  });

  describe("getAllSamples", () => {
    it("devuelve las muestras que entrega el repository", async () => {
      samplesRepositoryMock.findAll.mockResolvedValue([existingSample]);

      const result = await samplesService.getAllSamples();

      expect(result).toEqual([existingSample]);
      expect(samplesRepositoryMock.findAll).toHaveBeenCalledTimes(1);
    });
  });

  describe("getSampleById", () => {
    it("devuelve la muestra cuando existe", async () => {
      samplesRepositoryMock.findById.mockResolvedValue(existingSample);

      const result = await samplesService.getSampleById("sample-001");

      expect(result).toEqual(existingSample);
      expect(samplesRepositoryMock.findById).toHaveBeenCalledWith("sample-001");
    });

    it("lanza NotFoundException cuando no existe", async () => {
      samplesRepositoryMock.findById.mockResolvedValue(undefined);

      await expect(samplesService.getSampleById("nope")).rejects.toThrow(NotFoundException);
    });
  });

  describe("createSample", () => {
    it("genera un id y convierte la fecha de texto a Date", async () => {
      // El repository falso devuelve lo mismo que recibe
      samplesRepositoryMock.create.mockImplementation(async (newSample: Sample) => newSample);

      const createdSample = await samplesService.createSample(validDto);

      expect(typeof createdSample.id).toBe("string");
      expect(createdSample.id.length).toBeGreaterThan(0);
      expect(createdSample.collectionDate).toEqual(new Date(validDto.collectionDate));
      expect(createdSample.title).toBe(validDto.title);
      expect(samplesRepositoryMock.create).toHaveBeenCalledWith(createdSample);
    });
  });

  describe("updateSample (PUT)", () => {
    it("envia al repository todos los campos y la fecha ya convertida", async () => {
      samplesRepositoryMock.findById.mockResolvedValue(existingSample);

      const result = await samplesService.updateSample("sample-001", validDto);

      expect(samplesRepositoryMock.update).toHaveBeenCalledWith(
        "sample-001",
        expect.objectContaining({
          title: validDto.title,
          collectionDate: new Date(validDto.collectionDate),
        }),
      );
      expect(result).toEqual(existingSample);
    });

    it("lanza NotFoundException y no actualiza si la muestra no existe", async () => {
      samplesRepositoryMock.findById.mockResolvedValue(undefined);

      await expect(samplesService.updateSample("nope", validDto)).rejects.toThrow(NotFoundException);
      expect(samplesRepositoryMock.update).not.toHaveBeenCalled();
    });
  });

  describe("patchSample (PATCH)", () => {
    it("envia al repository solo los campos recibidos", async () => {
      samplesRepositoryMock.findById.mockResolvedValue(existingSample);

      await samplesService.patchSample("sample-001", { title: "Nuevo titulo" });

      expect(samplesRepositoryMock.update).toHaveBeenCalledWith("sample-001", {
        title: "Nuevo titulo",
      });
    });

    it("convierte la fecha a Date cuando viene en los cambios", async () => {
      samplesRepositoryMock.findById.mockResolvedValue(existingSample);

      await samplesService.patchSample("sample-001", { collectionDate: "2026-12-05T00:00:00Z" });

      expect(samplesRepositoryMock.update).toHaveBeenCalledWith("sample-001", {
        collectionDate: new Date("2026-12-05T00:00:00Z"),
      });
    });

    it("lanza NotFoundException y no actualiza si la muestra no existe", async () => {
      samplesRepositoryMock.findById.mockResolvedValue(undefined);

      await expect(samplesService.patchSample("nope", { title: "x" })).rejects.toThrow(
        NotFoundException,
      );
      expect(samplesRepositoryMock.update).not.toHaveBeenCalled();
    });
  });

  describe("deleteSample", () => {
    it("elimina la muestra cuando existe", async () => {
      samplesRepositoryMock.findById.mockResolvedValue(existingSample);

      await samplesService.deleteSample("sample-001");

      expect(samplesRepositoryMock.delete).toHaveBeenCalledWith("sample-001");
    });

    it("lanza NotFoundException y no elimina si la muestra no existe", async () => {
      samplesRepositoryMock.findById.mockResolvedValue(undefined);

      await expect(samplesService.deleteSample("nope")).rejects.toThrow(NotFoundException);
      expect(samplesRepositoryMock.delete).not.toHaveBeenCalled();
    });
  });
});