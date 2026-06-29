import { Injectable } from '@nestjs/common';
import {
  EmailType,
  SYSTEM_PROMPT,
  Tone,
} from '../../common/constants/email.constants';
import { USER_PROMPT_CONSTRAINTS } from '../../common/constants/prompt.constants';
import { FEW_SHOT_EXAMPLES } from '../../common/constants/few-shot-examples.constant';
import { OFF_TOPIC_FEW_SHOT_MESSAGES } from '../../common/constants/off-topic-example.constant';
import { GenerateEmailDto } from './dto/generate-email.dto';

export interface ChatMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

@Injectable()
export class PromptBuilderService {
  buildSystemPrompt(): string {
    return SYSTEM_PROMPT;
  }

  buildUserPrompt(dto: GenerateEmailDto, isFollowUp = false): string {
    const sections = [
      '## Email Type',
      this.formatEmailType(dto.emailType),
      '',
      '## Tone',
      this.formatTone(dto.tone),
      '',
      '## Requirements',
      dto.prompt,
    ];

    if (isFollowUp) {
      sections.push(
        '',
        '## Conversation continuity',
        'This is a follow-up in an ongoing email conversation. Preserve sender details (name, position, company, contact info) from prior messages when the user does not repeat them. Keep the same sign-off block when appropriate.',
      );
    }

    sections.push(
      '',
      USER_PROMPT_CONSTRAINTS,
      '',
      '## Output Format',
      'Respond with a JSON object containing exactly these fields:',
      '{',
      '  "subject": "email subject line",',
      '  "emailBody": "full email body with proper greeting and sign-off",',
      `  "tone": "${dto.tone}",`,
      `  "emailType": "${dto.emailType}"`,
      '}',
      '',
      'Ensure the email is well-structured, grammatically correct, and matches the specified tone and type.',
    );

    return sections.join('\n');
  }

  buildMessages(
    dto: GenerateEmailDto,
    threadContext: ChatMessage[] = [],
  ): ChatMessage[] {
    const messages: ChatMessage[] = [
      { role: 'system', content: this.buildSystemPrompt() },
    ];

    messages.push(...OFF_TOPIC_FEW_SHOT_MESSAGES);

    if (dto.useFewShot !== false) {
      const examples = FEW_SHOT_EXAMPLES.filter(
        (ex) => ex.emailType === dto.emailType,
      ).slice(0, 2);

      if (examples.length === 0) {
        messages.push(...this.buildFewShotMessages(FEW_SHOT_EXAMPLES.slice(0, 1)));
      } else {
        messages.push(...this.buildFewShotMessages(examples));
      }
    }

    if (threadContext.length > 0) {
      messages.push(...threadContext);
    }

    messages.push({
      role: 'user',
      content: this.buildUserPrompt(dto, threadContext.length > 0),
    });
    return messages;
  }

  private buildFewShotMessages(
    examples: typeof FEW_SHOT_EXAMPLES,
  ): ChatMessage[] {
    const messages: ChatMessage[] = [];

    for (const example of examples) {
      messages.push({
        role: 'user',
        content: `Write a ${example.emailType} email with subject and body.`,
      });
      messages.push({
        role: 'assistant',
        content: JSON.stringify({
          subject: example.subject,
          emailBody: example.body,
          tone: 'professional',
          emailType: example.emailType,
        }),
      });
    }

    return messages;
  }

  private formatEmailType(type: EmailType): string {
    return type.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
  }

  private formatTone(tone: Tone): string {
    return tone.charAt(0).toUpperCase() + tone.slice(1);
  }

  getTemperatureForTone(tone: Tone, defaultTemp: number): number {
    switch (tone) {
      case Tone.FORMAL:
      case Tone.PROFESSIONAL:
        return Math.min(defaultTemp, 0.35);
      case Tone.APOLOGETIC:
      case Tone.FRIENDLY:
        return Math.min(defaultTemp, 0.45);
      case Tone.PERSUASIVE:
        return Math.min(Math.max(defaultTemp, 0.55), 0.65);
      case Tone.CASUAL:
        return Math.min(Math.max(defaultTemp, 0.6), 0.7);
      default:
        return Math.min(defaultTemp, 0.5);
    }
  }
}
