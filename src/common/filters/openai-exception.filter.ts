import OpenAI from 'openai';
import {
  ExceptionFilter,
  Catch,
  ArgumentsHost,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { Response } from 'express';

@Catch(OpenAI.APIError)
export class OpenAIExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(OpenAIExceptionFilter.name);

  catch(exception: InstanceType<typeof OpenAI.APIError>, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();

    this.logger.error(`OpenAI API error: ${exception.message}`, exception.stack);

    const status =
      exception.status === 429
        ? HttpStatus.TOO_MANY_REQUESTS
        : exception.status && exception.status >= 400 && exception.status < 500
          ? HttpStatus.BAD_REQUEST
          : HttpStatus.BAD_GATEWAY;

    response.status(status).json({
      statusCode: status,
      message:
        exception.status === 429
          ? 'Rate limit exceeded. Please try again later.'
          : 'Failed to generate email. Please try again.',
      timestamp: new Date().toISOString(),
    });
  }
}
