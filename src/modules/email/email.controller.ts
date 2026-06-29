import {
  Body,
  Controller,
  Post,
  Res,
  UseGuards,
} from '@nestjs/common';
import type { Response } from 'express';
import { Throttle } from '@nestjs/throttler';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
} from '@nestjs/swagger';
import {
  CurrentUser,
  JwtPayload,
} from '../../common/decorators/current-user.decorator';
import { OptionalJwtAuthGuard } from '../auth/guards/optional-jwt-auth.guard';
import { EmailService } from './email.service';
import { GenerateEmailDto } from './dto/generate-email.dto';

@ApiTags('Email Generation')
@ApiBearerAuth()
@Controller('email')
export class EmailController {
  constructor(private readonly emailService: EmailService) {}

  @Post('generate')
  @UseGuards(OptionalJwtAuthGuard)
  @Throttle({ default: { limit: 10, ttl: 60000 } })
  @ApiOperation({ summary: 'Generate an email (non-streaming)' })
  @ApiResponse({ status: 200, description: 'Email generated successfully' })
  @ApiResponse({ status: 400, description: 'Invalid request or off-topic prompt' })
  generate(
    @Body() dto: GenerateEmailDto,
    @CurrentUser() user: JwtPayload | null,
  ) {
    return this.emailService.generateEmail(dto, user?.sub);
  }

  @Post('stream')
  @UseGuards(OptionalJwtAuthGuard)
  @Throttle({ default: { limit: 10, ttl: 60000 } })
  @ApiOperation({ summary: 'Generate an email with Server-Sent Events streaming' })
  @ApiResponse({ status: 200, description: 'SSE stream of email generation' })
  async stream(
    @Body() dto: GenerateEmailDto,
    @CurrentUser() user: JwtPayload | null,
    @Res() res: Response,
  ) {
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders();

    try {
      for await (const event of this.emailService.streamEmail(dto, user?.sub)) {
        res.write(`event: ${event.type}\ndata: ${event.data}\n\n`);
      }
    } catch (error) {
      const message =
        error instanceof Error ? error.message : 'Stream failed';
      res.write(
        `event: error\ndata: ${JSON.stringify({ message })}\n\n`,
      );
    } finally {
      res.end();
    }
  }
}
