import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  InternalServerErrorException,
  Logger,
} from '@nestjs/common';
import { GqlArgumentsHost, GqlContextType } from '@nestjs/graphql';
import type { Request, Response } from 'express';
import type { GraphQLResolveInfo } from 'graphql';

/**
 * Estructura esperada del cuerpo de respuesta interno de una HttpException.
 */
interface HttpExceptionResponseBody {
  message?: string | string[];
  error?: string;
}

/**
 * Formato uniforme de respuesta JSON para errores de la API REST.
 */
interface ErrorResponsePayload {
  statusCode: number;
  error: string;
  message: string | string[];
  path: string;
  timestamp: string;
}

/**
 * Filtro global de excepciones (AOP) que centraliza el registro de errores
 * y garantiza una respuesta uniforme para todos los endpoints HTTP.
 */
@Catch()
export class HttpExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(HttpExceptionFilter.name);

  /**
   * Captura cualquier excepcion no manejada, registra el incidente en consola
   * con el nivel correspondiente y envia la respuesta estructurada al cliente.
   *
   * @param exception Excepcion lanzada durante el ciclo de vida de la peticion.
   * @param host Envoltorio de argumentos del contexto de ejecucion.
   */
  catch(exception: unknown, host: ArgumentsHost): void {
    const contextType = host.getType<GqlContextType>();

    if (contextType === 'graphql') {
      this.logGraphQlError(exception, host);
    }

    // Delega el manejo de excepciones a GraphQL u otros contextos si no es HTTP
    if (contextType !== 'http') {
      if (exception instanceof Error) {
        throw exception;
      }
      throw new InternalServerErrorException('Error interno del servidor');
    }

    const httpContext = host.switchToHttp();
    const request = httpContext.getRequest<Request>();
    const response = httpContext.getResponse<Response>();

    const { statusCode, error, message } = this.extractErrorDetails(exception);

    const payload: ErrorResponsePayload = {
      statusCode,
      error,
      message,
      path: request.originalUrl,
      timestamp: new Date().toISOString(),
    };

    const formattedMessage = Array.isArray(message)
      ? message.join('; ')
      : message;
    const logLine = `${request.method} ${request.originalUrl} [${statusCode}] - ${formattedMessage}`;

    if (statusCode >= HttpStatus.INTERNAL_SERVER_ERROR) {
      const stack = exception instanceof Error ? exception.stack : undefined;
      this.logger.error(logLine, stack);
    } else {
      this.logger.warn(logLine);
    }

    response.status(statusCode).json(payload);
  }

  /**
   * Registra en consola los errores ocurridos en operaciones GraphQL usando
   * GqlArgumentsHost antes de delegar el formato de respuesta a Apollo Server.
   *
   * @param exception Excepcion capturada durante la ejecucion del resolver.
   * @param host Envoltorio de argumentos del contexto de ejecucion.
   */
  private logGraphQlError(exception: unknown, host: ArgumentsHost): void {
    const gqlHost = GqlArgumentsHost.create(host);
    const info = gqlHost.getInfo<GraphQLResolveInfo | undefined>();
    const operation = info?.parentType.name.toUpperCase() ?? 'OPERATION';
    const fieldName = info?.fieldName ?? 'unknown';
    const { statusCode, message } = this.extractErrorDetails(exception);
    const formattedMessage = Array.isArray(message)
      ? message.join('; ')
      : message;
    const logLine = `GRAPHQL ${operation} ${fieldName} [${statusCode}] - ${formattedMessage}`;

    if (statusCode >= HttpStatus.INTERNAL_SERVER_ERROR) {
      const stack = exception instanceof Error ? exception.stack : undefined;
      this.logger.error(logLine, stack);
    } else {
      this.logger.warn(logLine);
    }
  }

  /**
   * Extrae codigo de estado, nombre del error y mensaje legible a partir de la excepcion.
   *
   * @param exception Excepcion original capturada por el filtro.
   * @returns Objeto normalizado con statusCode, error y message.
   */
  private extractErrorDetails(exception: unknown): {
    statusCode: number;
    error: string;
    message: string | string[];
  } {
    if (exception instanceof HttpException) {
      const statusCode = exception.getStatus();
      const exceptionResponse = exception.getResponse();

      if (typeof exceptionResponse === 'string') {
        return {
          statusCode,
          error: exception.name,
          message: exceptionResponse,
        };
      }

      if (typeof exceptionResponse === 'object' && exceptionResponse !== null) {
        const body = exceptionResponse as HttpExceptionResponseBody;
        return {
          statusCode,
          error: body.error ?? exception.name,
          message: body.message ?? exception.message,
        };
      }

      return {
        statusCode,
        error: exception.name,
        message: exception.message,
      };
    }

    return {
      statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
      error: 'Internal Server Error',
      message: 'Error interno del servidor',
    };
  }
}