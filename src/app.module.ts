import { ApolloDriver, ApolloDriverConfig } from '@nestjs/apollo';
import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { GraphQLModule } from '@nestjs/graphql';
import { ServeStaticModule } from '@nestjs/serve-static';
import { join } from 'path';
import { SamplesModule } from './samples/samples.module';

@Module({
  imports: [
    // Carga las variables del archivo .env y las deja disponibles en toda la app
    ConfigModule.forRoot({ isGlobal: true }),
    // Sirve la interfaz web estatica en "/" excluyendo las rutas de REST y GraphQL
    ServeStaticModule.forRoot({
      rootPath: join(process.cwd(), 'public'),
      exclude: ['/api{/*path}', '/graphql{/*path}'],
    }),
    // API GraphQL en modo code-first con autodocumentación en Apollo Sandbox (/graphql)
    GraphQLModule.forRoot<ApolloDriverConfig>({
      driver: ApolloDriver,
      autoSchemaFile: true,
      sortSchema: true,
    }),
    SamplesModule,
  ],
})
export class AppModule {}
