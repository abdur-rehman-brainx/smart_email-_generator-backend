import {
  IsEnum,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  Max,
  Min,
  MinLength,
  MaxLength,
  ValidateNested,
  ArrayMaxSize,
} from 'class-validator';
import { Type } from 'class-transformer';
import {
  AiModel,
  EmailType,
  Tone,
} from '../../../common/constants/email.constants';
import { ContextMessageDto } from './context-message.dto';

export class GenerateEmailDto {
  @IsString()
  @IsNotEmpty()
  @MinLength(10, { message: 'Prompt must be at least 10 characters' })
  @MaxLength(2000, { message: 'Prompt cannot exceed 2000 characters' })
  prompt: string;

  @IsEnum(EmailType)
  emailType: EmailType;

  @IsEnum(Tone)
  tone: Tone;

  @IsEnum(AiModel)
  @IsOptional()
  model?: AiModel = AiModel.GPT_4O_MINI;

  @IsString()
  @IsOptional()
  threadId?: string;

  @IsOptional()
  @ValidateNested({ each: true })
  @Type(() => ContextMessageDto)
  @ArrayMaxSize(2)
  contextMessages?: ContextMessageDto[];

  @IsNumber()
  @Min(0)
  @Max(2)
  @IsOptional()
  temperature?: number;

  @IsNumber()
  @Min(100)
  @Max(4096)
  @IsOptional()
  maxTokens?: number;

  @IsOptional()
  useFewShot?: boolean = true;
}
