import {
  CallHandler,
  ExecutionContext,
  HttpException,
  HttpStatus,
  Injectable,
  Logger,
  NestInterceptor,
} from '@nestjs/common';
import { GqlContextType, GqlExecutionContext } from '@nestjs/graphql';
import type { Request, Response } from 'express';
import type { GraphQLResolveInfo } from 'graphql';
import { Observable, tap } from 'rxjs';

/**
 * Aspecto global de auditoria y registro (AOP) para peticiones HTTP y GraphQL.
 * Intercepta el flujo antes y despues del manejador (pointcut)
 * para medir el tiempo de ejecucion y registrar operacion, destino y resultado.
 */
@Injectable()
export class LoggingInterceptor implements NestInterceptor {
  private readonly logger = new Logger(LoggingInterceptor.name);

  /**
   * Intercepta la peticion entrante y observa el flujo de respuesta o error.
   *
   * @param context Contexto de ejecucion actual de NestJS.
   * @param next Manejador que invoca el controlador o resolver destino.
   * @returns Flujo Observable con la respuesta original sin alterarla.
   */
  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const contextType = context.getType<GqlContextType>();

    if (contextType === 'graphql') {
      return this.interceptGraphQl(context, next);
    }

    if (contextType !== 'http') {
      return next.handle();
    }

    const httpContext = context.switchToHttp();
    const request = httpContext.getRequest<Request>();
    const response = httpContext.getResponse<Response>();
    const { method, originalUrl } = request;
    const startTime = Date.now();

    return next.handle().pipe(
      tap({
        next: () => {
          const elapsedMs = Date.now() - startTime;
          this.logger.log(
            `${method} ${originalUrl} -> ${response.statusCode} OK (${elapsedMs}ms)`,
          );
        },
        error: (error: unknown) => {
          const elapsedMs = Date.now() - startTime;
          const statusCode = this.resolveStatusCode(error);
          const logMessage = `${method} ${originalUrl} -> ${statusCode} ERROR (${elapsedMs}ms)`;

          if (statusCode >= HttpStatus.INTERNAL_SERVER_ERROR) {
            this.logger.error(logMessage);
          } else {
            this.logger.warn(logMessage);
          }
        },
      }),
    );
  }

  /**
   * Intercepta operaciones GraphQL usando GqlExecutionContext para registrar
   * tipo de operacion (QUERY/MUTATION), campo ejecutado, tiempo y resultado.
   *
   * @param context Contexto de ejecucion de NestJS para la operacion GraphQL.
   * @param next Manejador que invoca el resolver destino.
   * @returns Flujo Observable con la respuesta original del resolver.
   */
  private interceptGraphQl(
    context: ExecutionContext,
    next: CallHandler,
  ): Observable<unknown> {
    const gqlContext = GqlExecutionContext.create(context);
    const info = gqlContext.getInfo<GraphQLResolveInfo | undefined>();
    const operation = info?.parentType.name.toUpperCase() ?? 'OPERATION';
    const fieldName = info?.fieldName ?? 'unknown';
    const startTime = Date.now();

    return next.handle().pipe(
      tap({
        next: () => {
          const elapsedMs = Date.now() - startTime;
          this.logger.log(
            `GRAPHQL ${operation} ${fieldName} -> OK (${elapsedMs}ms)`,
          );
        },
        error: (error: unknown) => {
          const elapsedMs = Date.now() - startTime;
          const statusCode = this.resolveStatusCode(error);
          const logMessage = `GRAPHQL ${operation} ${fieldName} -> ${statusCode} ERROR (${elapsedMs}ms)`;

          if (statusCode >= HttpStatus.INTERNAL_SERVER_ERROR) {
            this.logger.error(logMessage);
          } else {
            this.logger.warn(logMessage);
          }
        },
      }),
    );
  }

  /**
   * Determina el codigo de estado HTTP asociado a una excepcion capturada.
   *
   * @param error Excepcion emitida por el pipe, controlador, resolver o servicio.
   * @returns Codigo HTTP correspondiente o 500 si es un error no controlado.
   */
  private resolveStatusCode(error: unknown): number {
    if (error instanceof HttpException) {
      return error.getStatus();
    }
    return HttpStatus.INTERNAL_SERVER_ERROR;
  }
}