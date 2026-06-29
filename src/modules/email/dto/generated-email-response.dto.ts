import { IsEnum, IsString } from 'class-validator';
import { EmailType, Tone } from '../../../common/constants/email.constants';

export class GeneratedEmailResponseDto {
  @IsString()
  subject: string;

  @IsString()
  emailBody: string;

  @IsEnum(Tone)
  tone: Tone;

  @IsEnum(EmailType)
  emailType: EmailType;

  usage?: {
    promptTokens: number;
    completionTokens: number;
    totalTokens: number;
  };
}
