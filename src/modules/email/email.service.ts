import {
  BadRequestException,
  Injectable,
  Logger,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import sanitizeHtml from 'sanitize-html';
import {
  AiModel,
  THREAD_CONTEXT_MESSAGE_LIMIT,
} from '../../common/constants/email.constants';
import { OFF_TOPIC_USER_MESSAGE } from '../../common/constants/prompt.constants';
import { HistoryService } from '../history/history.service';
import { GenerateEmailDto } from './dto/generate-email.dto';
import { GeneratedEmailResponseDto } from './dto/generated-email-response.dto';
import { OpenAIService } from './openai.service';
import { PromptBuilderService, ChatMessage } from './prompt-builder.service';
import { PromptGuardService } from './prompt-guard.service';

@Injectable()
export class EmailService {
  private readonly logger = new Logger(EmailService.name);

  constructor(
    private readonly promptBuilder: PromptBuilderService,
    private readonly promptGuard: PromptGuardService,
    private readonly openAIService: OpenAIService,
    private readonly configService: ConfigService,
    private readonly historyService: HistoryService,
  ) {}

  async generateEmail(
    dto: GenerateEmailDto,
    userId?: string,
  ): Promise<GeneratedEmailResponseDto> {
    const sanitizedDto = this.sanitizeDto(dto);
    const threadContext = await this.resolveThreadContext(sanitizedDto, userId);
    const scopeRefusal = this.getScopeRefusal(sanitizedDto, threadContext);
    if (scopeRefusal) return scopeRefusal;

    const model = this.resolveModel(sanitizedDto.model);
    const defaultTemp = this.configService.get<number>('openai.temperature') ?? 0.7;
    const temperature =
      sanitizedDto.temperature ??
      this.promptBuilder.getTemperatureForTone(sanitizedDto.tone, defaultTemp);
    const maxTokens =
      sanitizedDto.maxTokens ??
      this.configService.get<number>('openai.maxTokens') ??
      1024;

    const messages = this.promptBuilder.buildMessages(sanitizedDto, threadContext);
    const result = await this.openAIService.createCompletion(
      messages,
      model,
      temperature,
      maxTokens,
    );

    return this.parseResponse(result.content, result.usage);
  }

  async *streamEmail(
    dto: GenerateEmailDto,
    userId?: string,
  ): AsyncGenerator<{ type: string; data: string }> {
    const sanitizedDto = this.sanitizeDto(dto);
    const threadContext = await this.resolveThreadContext(sanitizedDto, userId);
    const scopeRefusal = this.getScopeRefusal(sanitizedDto, threadContext);
    if (scopeRefusal) {
      yield { type: 'done', data: JSON.stringify(scopeRefusal) };
      return;
    }

    const model = this.resolveModel(sanitizedDto.model);
    const defaultTemp = this.configService.get<number>('openai.temperature') ?? 0.7;
    const temperature =
      sanitizedDto.temperature ??
      this.promptBuilder.getTemperatureForTone(sanitizedDto.tone, defaultTemp);
    const maxTokens =
      sanitizedDto.maxTokens ??
      this.configService.get<number>('openai.maxTokens') ??
      1024;

    const messages = this.promptBuilder.buildMessages(sanitizedDto, threadContext);
    let accumulated = '';

    for await (const chunk of this.openAIService.createStream(
      messages,
      model,
      temperature,
      maxTokens,
    )) {
      if (chunk.content) {
        accumulated += chunk.content;
        yield { type: 'chunk', data: chunk.content };
      }

      if (chunk.done) {
        try {
          const parsed = this.parseResponse(accumulated);
          yield { type: 'done', data: JSON.stringify(parsed) };
        } catch {
          yield {
            type: 'error',
            data: JSON.stringify({ message: 'Failed to parse streamed response' }),
          };
        }
      }
    }
  }

  private async resolveThreadContext(
    dto: GenerateEmailDto,
    userId?: string,
  ): Promise<ChatMessage[]> {
    if (dto.contextMessages?.length) {
      return this.mapContextMessages(dto.contextMessages);
    }

    if (dto.threadId && userId) {
      return this.historyService.getThreadContextMessages(userId, dto.threadId);
    }

    return [];
  }

  private mapContextMessages(
    contextMessages: GenerateEmailDto['contextMessages'],
  ): ChatMessage[] {
    if (!contextMessages?.length) return [];

    return contextMessages
      .slice(-THREAD_CONTEXT_MESSAGE_LIMIT)
      .map((message) => ({
        role: message.role,
        content: sanitizeHtml(message.content, {
          allowedTags: [],
          allowedAttributes: {},
        }),
      }));
  }

  private sanitizeDto(dto: GenerateEmailDto): GenerateEmailDto {
    return {
      ...dto,
      prompt: sanitizeHtml(dto.prompt, { allowedTags: [], allowedAttributes: {} }),
    };
  }

  private getScopeRefusal(
    dto: GenerateEmailDto,
    threadContext: ChatMessage[],
  ): GeneratedEmailResponseDto | null {
    const guard = this.promptGuard.validatePrompt(
      dto.prompt,
      threadContext.length > 0,
    );

    if (guard.allowed) return null;

    return {
      subject: 'Email assistance only',
      emailBody: guard.reason ?? OFF_TOPIC_USER_MESSAGE,
      tone: dto.tone,
      emailType: dto.emailType,
    };
  }

  private resolveModel(model?: AiModel): string {
    if (model) return model;
    return this.configService.get<string>('openai.modelDefault') ?? 'gpt-4o-mini';
  }

  private parseResponse(
    content: string,
    usage?: { promptTokens: number; completionTokens: number; totalTokens: number },
  ): GeneratedEmailResponseDto {
    try {
      const parsed = JSON.parse(content) as GeneratedEmailResponseDto;

      if (!parsed.subject || !parsed.emailBody) {
        throw new BadRequestException('Invalid response structure from AI');
      }

      return {
        subject: parsed.subject,
        emailBody: parsed.emailBody,
        tone: parsed.tone,
        emailType: parsed.emailType,
        usage,
      };
    } catch (error) {
      if (error instanceof BadRequestException) throw error;
      this.logger.error('Failed to parse OpenAI response', content);
      throw new BadRequestException('Failed to parse AI response');
    }
  }
}
