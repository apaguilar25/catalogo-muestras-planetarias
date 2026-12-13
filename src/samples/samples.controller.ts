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
import { CreateSampleDto } from "./dto/create-sample.dto";
import { UpdateSampleDto } from "./dto/update-sample.dto";
import { Sample } from "./entities/sample.entity";
import { SamplesService } from "./samples.service";

@Controller("samples")
export class SamplesController {
  constructor(private readonly samplesService: SamplesService) {}

  @Get()
  async getAllSamples(): Promise<Sample[]> {
    return this.samplesService.getAllSamples();
  }

  @Get(":id")
  async getSampleById(@Param("id") sampleId: string): Promise<Sample> {
    return this.samplesService.getSampleById(sampleId);
  }

  @Post()
  async createSample(@Body() createSampleDto: CreateSampleDto): Promise<Sample> {
    return this.samplesService.createSample(createSampleDto);
  }

  @Put(":id")
  async updateSample(
    @Param("id") sampleId: string,
    @Body() createSampleDto: CreateSampleDto,
  ): Promise<Sample> {
    return this.samplesService.updateSample(sampleId, createSampleDto);
  }

  @Patch(":id")
  async patchSample(
    @Param("id") sampleId: string,
    @Body() updateSampleDto: UpdateSampleDto,
  ): Promise<Sample> {
    return this.samplesService.patchSample(sampleId, updateSampleDto);
  }

  @Delete(":id")
  @HttpCode(HttpStatus.NO_CONTENT)
  async deleteSample(@Param("id") sampleId: string): Promise<void> {
    return this.samplesService.deleteSample(sampleId);
  }
}