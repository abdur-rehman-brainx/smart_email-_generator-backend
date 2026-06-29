import {
  ExceptionFilter,
  Catch,
  ArgumentsHost,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { Request, Response } from 'express';
import OpenAI from 'openai';

@Catch()
export class GlobalExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(GlobalExceptionFilter.name);

  catch(exception: unknown, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest<Request>();
    const isProduction = process.env.NODE_ENV === 'production';

    if (exception instanceof OpenAI.APIError) {
      return this.handleOpenAIError(exception, response, request);
    }

    if (exception instanceof HttpException) {
      return this.handleHttpException(exception, response, request, isProduction);
    }

    this.logger.error(
      `Unhandled exception: ${request.method} ${request.url}`,
      exception instanceof Error ? exception.stack : String(exception),
    );

    response.status(HttpStatus.INTERNAL_SERVER_ERROR).json({
      success: false,
      data: null,
      statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
      message: 'Internal server error',
      timestamp: new Date().toISOString(),
      path: request.url,
    });
  }

  private handleOpenAIError(
    exception: InstanceType<typeof OpenAI.APIError>,
    response: Response,
    request: Request,
  ) {
    this.logger.error(`OpenAI API error: ${exception.message}`, exception.stack);

    const status =
      exception.status === 429
        ? HttpStatus.TOO_MANY_REQUESTS
        : exception.status && exception.status >= 400 && exception.status < 500
          ? HttpStatus.BAD_REQUEST
          : HttpStatus.BAD_GATEWAY;

    const message =
      exception.status === 429
        ? 'Rate limit exceeded. Please try again later.'
        : 'Failed to generate email. Please try again.';

    response.status(status).json({
      success: false,
      data: null,
      statusCode: status,
      message,
      timestamp: new Date().toISOString(),
      path: request.url,
    });
  }

  private handleHttpException(
    exception: HttpException,
    response: Response,
    request: Request,
    isProduction: boolean,
  ) {
    const status = exception.getStatus();
    const exceptionResponse = exception.getResponse();

    if (status >= 500) {
      this.logger.error(
        `${request.method} ${request.url}`,
        exception.stack,
      );
    }

    const errorBody =
      typeof exceptionResponse === 'string'
        ? { message: exceptionResponse }
        : (exceptionResponse as Record<string, unknown>);

    response.status(status).json({
      success: false,
      data: null,
      statusCode: status,
      timestamp: new Date().toISOString(),
      path: request.url,
      ...(isProduction && status >= 500
        ? { message: 'Internal server error' }
        : errorBody),
    });
  }
}
