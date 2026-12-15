import {
  CallHandler,
  ExecutionContext,
  HttpException,
  HttpStatus,
  Injectable,
  Logger,
  NestInterceptor,
} from '@nestjs/common';
import type { Request, Response } from 'express';
import { Observable, tap } from 'rxjs';

/**
 * Aspecto global de auditoria y registro (AOP) para peticiones HTTP.
 * Intercepta el flujo antes y despues del manejador de ruta (pointcut)
 * para medir el tiempo de ejecucion y registrar metodo, URL y resultado.
 */
@Injectable()
export class LoggingInterceptor implements NestInterceptor {
  private readonly logger = new Logger(LoggingInterceptor.name);

  /**
   * Intercepta la peticion entrante y observa el flujo de respuesta o error.
   *
   * @param context Contexto de ejecucion actual de NestJS.
   * @param next Manejador que invoca el controlador destino.
   * @returns Flujo Observable con la respuesta original sin alterarla.
   */
  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    // Evita fallos en contextos no HTTP (como GraphQL) hasta que se adapten con GqlExecutionContext
    if (context.getType() !== 'http') {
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
   * Determina el codigo de estado HTTP asociado a una excepcion capturada.
   *
   * @param error Excepcion emitida por el pipe, controlador o servicio.
   * @returns Codigo HTTP correspondiente o 500 si es un error no controlado.
   */
  private resolveStatusCode(error: unknown): number {
    if (error instanceof HttpException) {
      return error.getStatus();
    }
    return HttpStatus.INTERNAL_SERVER_ERROR;
  }
}
