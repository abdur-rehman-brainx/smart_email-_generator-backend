import {
  IsEnum,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  MinLength,
} from 'class-validator';
import {
  AiModel,
  EmailType,
  Tone,
} from '../../../common/constants/email.constants';

export class CreateHistoryDto {
  @IsString()
  @IsNotEmpty()
  @MinLength(10)
  prompt: string;

  @IsEnum(EmailType)
  emailType: EmailType;

  @IsEnum(Tone)
  tone: Tone;

  @IsString()
  @IsNotEmpty()
  subject: string;

  @IsString()
  @IsNotEmpty()
  generatedEmail: string;

  @IsEnum(AiModel)
  model: AiModel;

  @IsString()
  @IsOptional()
  threadId?: string;

  @IsNumber()
  @IsOptional()
  promptTokens?: number;

  @IsNumber()
  @IsOptional()
  completionTokens?: number;
}
