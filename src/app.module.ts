import { Module } from "@nestjs/common";
import { ConfigModule } from "@nestjs/config";
import { SamplesModule } from "./samples/samples.module";

@Module({
  imports: [
    // Carga las variables del archivo .env y las deja disponibles en toda la app
    ConfigModule.forRoot({ isGlobal: true }),
    SamplesModule,
  ],
})
export class AppModule {}