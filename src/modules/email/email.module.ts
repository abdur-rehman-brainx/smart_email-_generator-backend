import { Module } from '@nestjs/common';
import { PassportModule } from '@nestjs/passport';
import { EmailController } from './email.controller';
import { EmailService } from './email.service';
import { OpenAIService } from './openai.service';
import { PromptBuilderService } from './prompt-builder.service';
import { PromptGuardService } from './prompt-guard.service';
import { HistoryModule } from '../history/history.module';
import { AuthModule } from '../auth/auth.module';
import { OptionalJwtAuthGuard } from '../auth/guards/optional-jwt-auth.guard';

@Module({
  imports: [HistoryModule, AuthModule, PassportModule],
  controllers: [EmailController],
  providers: [EmailService, OpenAIService, PromptBuilderService, PromptGuardService, OptionalJwtAuthGuard],
  exports: [EmailService],
})
export class EmailModule {}
