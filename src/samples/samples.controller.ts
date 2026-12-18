import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  Post,
  Put,
} from "@nestjs/common";
import {
  ApiBadRequestResponse,
  ApiCreatedResponse,
  ApiNoContentResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from "@nestjs/swagger";
import { CreateSampleDto } from "./dto/create-sample.dto";
import { UpdateSampleDto } from "./dto/update-sample.dto";
import { Sample } from "./entities/sample.entity";
import { SamplesService } from "./samples.service";

@ApiTags("samples")
@Controller("samples")
export class SamplesController {
  constructor(private readonly samplesService: SamplesService) {}

  @Get()
  @ApiOperation({ summary: "Lista todas las muestras" })
  @ApiOkResponse({ type: Sample, isArray: true, description: "Arreglo con todas las muestras" })
  async getAllSamples(): Promise<Sample[]> {
    return this.samplesService.getAllSamples();
  }

  @Get(":id")
  @ApiOperation({ summary: "Obtiene una muestra por su id" })
  @ApiOkResponse({ type: Sample, description: "Muestra encontrada" })
  @ApiNotFoundResponse({ description: "No existe una muestra con ese id" })
  async getSampleById(@Param("id") sampleId: string): Promise<Sample> {
    return this.samplesService.getSampleById(sampleId);
  }

  @Post()
  @ApiOperation({ summary: "Crea una muestra nueva" })
  @ApiCreatedResponse({ type: Sample, description: "Muestra creada con su id generado" })
  @ApiBadRequestResponse({ description: "Datos invalidos o campos no permitidos" })
  async createSample(@Body() createSampleDto: CreateSampleDto): Promise<Sample> {
    return this.samplesService.createSample(createSampleDto);
  }

  @Put(":id")
  @ApiOperation({ summary: "Actualiza una muestra enviando todos sus campos" })
  @ApiOkResponse({ type: Sample, description: "Muestra actualizada" })
  @ApiBadRequestResponse({ description: "Faltan campos o hay datos invalidos" })
  @ApiNotFoundResponse({ description: "No existe una muestra con ese id" })
  async updateSample(
    @Param("id") sampleId: string,
    @Body() createSampleDto: CreateSampleDto,
  ): Promise<Sample> {
    return this.samplesService.updateSample(sampleId, createSampleDto);
  }

  @Patch(":id")
  @ApiOperation({ summary: "Modifica solo los campos enviados de una muestra" })
  @ApiOkResponse({ type: Sample, description: "Muestra actualizada" })
  @ApiBadRequestResponse({ description: "Datos invalidos o campos no permitidos" })
  @ApiNotFoundResponse({ description: "No existe una muestra con ese id" })
  async patchSample(
    @Param("id") sampleId: string,
    @Body() updateSampleDto: UpdateSampleDto,
  ): Promise<Sample> {
    return this.samplesService.patchSample(sampleId, updateSampleDto);
  }

  @Delete(":id")
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: "Elimina una muestra" })
  @ApiNoContentResponse({ description: "Muestra eliminada, sin contenido en la respuesta" })
  @ApiNotFoundResponse({ description: "No existe una muestra con ese id" })
  async deleteSample(@Param("id") sampleId: string): Promise<void> {
    return this.samplesService.deleteSample(sampleId);
  }
}