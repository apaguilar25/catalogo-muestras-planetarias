import { NotFoundException } from "@nestjs/common";
import { Test, TestingModule } from "@nestjs/testing";
import { CreateSampleInput } from "./dto/create-sample.input";
import { UpdateSampleInput } from "./dto/update-sample.input";
import { Sample } from "./entities/sample.entity";
import { SampleProperty } from "./enums/sample-property.enum";
import { SampleSector } from "./enums/sample-sector.enum";
import { SampleStatus } from "./enums/sample-status.enum";
import { SamplesResolver } from "./samples.resolver";
import { SamplesService } from "./samples.service";

/**
 * Pruebas unitarias de {@link SamplesResolver}.
 * Aisla el resolver usando un mock de {@link SamplesService}.
 */
describe("SamplesResolver", () => {
  let resolver: SamplesResolver;

  const mockSample: Sample = {
    id: "sample-001",
    title: "Cristal de cuarzo azul",
    description: "Formacion cristalina hallada en la pared del crater.",
    status: SampleStatus.CATALOGED,
    properties: [SampleProperty.CRYSTALLINE],
    collectionDate: new Date("2026-11-02T10:00:00Z"),
    sector: SampleSector.NORTH_CRATER,
  };

  const mockSamplesService = {
    getAllSamples: jest.fn(),
    getSampleById: jest.fn(),
    createSample: jest.fn(),
    patchSample: jest.fn(),
    deleteSample: jest.fn(),
  };

  beforeEach(async () => {
    jest.clearAllMocks();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        SamplesResolver,
        {
          provide: SamplesService,
          useValue: mockSamplesService,
        },
      ],
    }).compile();

    resolver = module.get<SamplesResolver>(SamplesResolver);
  });

  it("debe estar definido", () => {
    expect(resolver).toBeDefined();
  });

  describe("getAllSamples (query samples)", () => {
    it("debe devolver todas las muestras desde el servicio", async () => {
      mockSamplesService.getAllSamples.mockResolvedValue([mockSample]);

      const result = await resolver.getAllSamples();

      expect(result).toEqual([mockSample]);
      expect(mockSamplesService.getAllSamples).toHaveBeenCalledTimes(1);
    });
  });

  describe("getSampleById (query sample)", () => {
    it("debe devolver la muestra correspondiente al id", async () => {
      mockSamplesService.getSampleById.mockResolvedValue(mockSample);

      const result = await resolver.getSampleById("sample-001");

      expect(result).toEqual(mockSample);
      expect(mockSamplesService.getSampleById).toHaveBeenCalledWith("sample-001");
    });

    it("debe propagar NotFoundException cuando el id no existe", async () => {
      mockSamplesService.getSampleById.mockRejectedValue(
        new NotFoundException("No existe la muestra con id nope"),
      );

      await expect(resolver.getSampleById("nope")).rejects.toThrow(NotFoundException);
    });
  });

  describe("createSample (mutation createSample)", () => {
    it("debe crear y devolver una nueva muestra", async () => {
      const input: CreateSampleInput = {
        title: "Hongo bioluminiscente",
        description: "Organismo que emite luz y reacciona al calor.",
        status: SampleStatus.SCANNING,
        properties: [SampleProperty.ORGANIC, SampleProperty.VOLATILE],
        collectionDate: "2026-12-01T00:00:00Z",
        sector: SampleSector.ABYSSAL_ZONE,
      };
      const createdSample: Sample = {
        id: "sample-new",
        title: input.title,
        description: input.description,
        status: input.status,
        properties: input.properties,
        collectionDate: new Date(input.collectionDate),
        sector: input.sector,
      };
      mockSamplesService.createSample.mockResolvedValue(createdSample);

      const result = await resolver.createSample(input);

      expect(result).toEqual(createdSample);
      expect(mockSamplesService.createSample).toHaveBeenCalledWith(input);
    });
  });

  describe("updateSample (mutation updateSample)", () => {
    it("debe delegar la actualizacion parcial en patchSample", async () => {
      const input: UpdateSampleInput = { status: SampleStatus.DECOMMISSIONED };
      const updatedSample: Sample = {
        id: mockSample.id,
        title: mockSample.title,
        description: mockSample.description,
        status: SampleStatus.DECOMMISSIONED,
        properties: mockSample.properties,
        collectionDate: mockSample.collectionDate,
        sector: mockSample.sector,
      };
      mockSamplesService.patchSample.mockResolvedValue(updatedSample);

      const result = await resolver.updateSample("sample-001", input);

      expect(result).toEqual(updatedSample);
      expect(mockSamplesService.patchSample).toHaveBeenCalledWith("sample-001", input);
    });

    it("debe propagar NotFoundException si la muestra a editar no existe", async () => {
      mockSamplesService.patchSample.mockRejectedValue(
        new NotFoundException("No existe la muestra con id nope"),
      );

      await expect(
        resolver.updateSample("nope", { status: SampleStatus.CATALOGED }),
      ).rejects.toThrow(NotFoundException);
    });
  });

  describe("deleteSample (mutation deleteSample)", () => {
    it("debe eliminar la muestra y devolver true", async () => {
      mockSamplesService.deleteSample.mockResolvedValue(undefined);

      const result = await resolver.deleteSample("sample-001");

      expect(result).toBe(true);
      expect(mockSamplesService.deleteSample).toHaveBeenCalledWith("sample-001");
    });

    it("debe propagar NotFoundException si la muestra a eliminar no existe", async () => {
      mockSamplesService.deleteSample.mockRejectedValue(
        new NotFoundException("No existe la muestra con id nope"),
      );

      await expect(resolver.deleteSample("nope")).rejects.toThrow(NotFoundException);
    });
  });
});