import { Injectable, Logger, ServiceUnavailableException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import OpenAI from 'openai';
import { ChatMessage } from './prompt-builder.service';

export interface CompletionResult {
  content: string;
  usage: {
    promptTokens: number;
    completionTokens: number;
    totalTokens: number;
  };
}

export interface StreamChunk {
  content: string;
  done: boolean;
}

@Injectable()
export class OpenAIService {
  private readonly logger = new Logger(OpenAIService.name);
  private client: OpenAI | null = null;
  private readonly maxRetries = 3;

  constructor(private readonly configService: ConfigService) {}

  private getClient(): OpenAI {
    if (this.client) return this.client;

    const apiKey = this.configService.get<string>('openai.apiKey');
    if (!apiKey) {
      throw new ServiceUnavailableException(
        'OpenAI API key is not configured. Set OPENAI_API_KEY in backend/.env',
      );
    }

    this.client = new OpenAI({ apiKey });
    return this.client;
  }

  async createCompletion(
    messages: ChatMessage[],
    model: string,
    temperature: number,
    maxTokens: number,
  ): Promise<CompletionResult> {
    const start = Date.now();
    let lastError: Error | undefined;

    for (let attempt = 1; attempt <= this.maxRetries; attempt++) {
      try {
        const response = await this.getClient().chat.completions.create({
          model,
          messages,
          temperature,
          max_tokens: maxTokens,
          response_format: { type: 'json_object' },
        });

        const content = response.choices[0]?.message?.content ?? '';
        const duration = Date.now() - start;

        this.logger.log(
          `OpenAI completion: model=${model}, tokens=${response.usage?.total_tokens ?? 0}, duration=${duration}ms`,
        );

        return {
          content,
          usage: {
            promptTokens: response.usage?.prompt_tokens ?? 0,
            completionTokens: response.usage?.completion_tokens ?? 0,
            totalTokens: response.usage?.total_tokens ?? 0,
          },
        };
      } catch (error) {
        lastError = error as Error;
        const isRetryable =
          error instanceof OpenAI.APIError &&
          (error.status === 429 || (error.status ?? 0) >= 500);

        if (isRetryable && attempt < this.maxRetries) {
          const delay = Math.pow(2, attempt) * 1000;
          this.logger.warn(
            `OpenAI retry ${attempt}/${this.maxRetries} after ${delay}ms`,
          );
          await this.sleep(delay);
          continue;
        }
        throw error;
      }
    }

    throw lastError;
  }

  async *createStream(
    messages: ChatMessage[],
    model: string,
    temperature: number,
    maxTokens: number,
  ): AsyncGenerator<StreamChunk> {
    const stream = await this.getClient().chat.completions.create({
      model,
      messages,
      temperature,
      max_tokens: maxTokens,
      response_format: { type: 'json_object' },
      stream: true,
    });

    for await (const chunk of stream) {
      const content = chunk.choices[0]?.delta?.content ?? '';
      if (content) {
        yield { content, done: false };
      }
    }

    yield { content: '', done: true };
  }

  private sleep(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }
}
