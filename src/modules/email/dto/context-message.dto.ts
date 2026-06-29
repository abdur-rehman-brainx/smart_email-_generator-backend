import { IsEnum, IsNotEmpty, IsString } from 'class-validator';

export class ContextMessageDto {
  @IsEnum(['user', 'assistant'])
  role: 'user' | 'assistant';

  @IsString()
  @IsNotEmpty()
  content: string;
}
