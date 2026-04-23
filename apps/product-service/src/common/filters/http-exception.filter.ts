import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  Logger,
} from '@nestjs/common';
import { Request, Response } from 'express';

@Catch()
export class HttpExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(HttpExceptionFilter.name);

  catch(exception: unknown, host: ArgumentsHost): void {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest<Request>();

    const status =
      exception instanceof HttpException ? exception.getStatus() : 500;
    const exceptionResponse: unknown =
      exception instanceof HttpException
        ? exception.getResponse()
        : 'Internal server error';

    const normalized = this.normalizeExceptionResponse(exceptionResponse);
    const logMessage = `${request.method} ${request.url} -> ${status} ${normalized.code}`;
    if (status >= 500) {
      this.logger.error(
        logMessage,
        exception instanceof Error ? exception.stack : undefined,
      );
    } else {
      this.logger.warn(logMessage);
    }

    response.status(status).json({
      success: false,
      statusCode: status,
      error: {
        code: normalized.code,
        message: normalized.message,
        details: normalized.details,
      },
      path: request.url,
      timestamp: new Date().toISOString(),
    });
  }

  private normalizeExceptionResponse(response: unknown): {
    code: string;
    message: string;
    details?: unknown;
  } {
    if (typeof response === 'string') {
      return {
        code: 'INTERNAL_SERVER_ERROR',
        message: response,
      };
    }

    if (response === null || typeof response !== 'object') {
      return {
        code: 'INTERNAL_SERVER_ERROR',
        message: 'Unexpected error',
      };
    }

    const responseObject = response as {
      error?: string;
      message?: string | string[];
      details?: unknown;
    };

    const message = Array.isArray(responseObject.message)
      ? responseObject.message.join(', ')
      : (responseObject.message ?? 'Unexpected error');

    const code = (responseObject.error ?? 'Request Error')
      .toString()
      .trim()
      .replace(/\s+/g, '_')
      .toUpperCase();

    return {
      code,
      message,
      details: responseObject.details,
    };
  }
}
