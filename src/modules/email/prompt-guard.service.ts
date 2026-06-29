import { Injectable } from '@nestjs/common';
import { OFF_TOPIC_USER_MESSAGE } from '../../common/constants/prompt.constants';

export interface PromptGuardResult {
  allowed: boolean;
  reason?: string;
}

const EMAIL_KEYWORDS = [
  'email',
  'e-mail',
  'mail',
  'inbox',
  'subject',
  'draft',
  'write to',
  'message to',
  'reply to',
  'respond to',
  'follow up',
  'follow-up',
  'followup',
  'application',
  'interview',
  'meeting',
  'reminder',
  'community',
  'colleague',
  'client',
  'customer',
  'manager',
  'boss',
  'hiring',
  'recruiter',
  'thank you',
  'thank-you',
  'apolog',
  'complaint',
  'support',
  'professional',
  'business',
  'greeting',
  'sign-off',
  'sign off',
  'cover letter',
  'outreach',
  'proposal',
  'invitation',
  'schedule',
  'dear ',
  'hi ',
  'hello ',
  'best regards',
  'sincerely',
  'to whom',
  'correspondence',
  'letter to',
  'note to',
  'reach out',
  'cold email',
  'newsletter',
];

const REFINEMENT_PATTERNS = [
  /^(make|make it|can you make|please make|could you make)/i,
  /\b(shorter|longer|more formal|more casual|more friendly|more professional|more persuasive)\b/i,
  /\b(rewrite|rephrase|revise|edit|refine|improve|fix|change|update|adjust|shorten|expand)\b/i,
  /\b(subject line|opening|closing|signature|paragraph|bullet|salutation|sign-off|signoff)\b/i,
  /^(try again|regenerate|another version|different version)/i,
];

const OFF_TOPIC_PATTERNS = [
  /\b(write|generate|create|build|make me)\s+(a|an|me)?\s*(python|javascript|java|typescript|react|code|script|program|function|recipe|poem|essay|story|song|sql query)\b/i,
  /\b(capital of|weather in|stock price|crypto|bitcoin|solve this|math problem|equation)\b/i,
  /\b(political opinion|medical advice|legal advice|investment advice|diagnose|symptoms)\b/i,
  /\b(homework|assignment due|exam answer|quiz answer)\b/i,
];

const GENERAL_QUESTION_PATTERN =
  /^(what|who|when|where|why|how|explain|tell me about|define|describe|calculate|list|give me)\s+/i;

@Injectable()
export class PromptGuardService {
  validatePrompt(prompt: string, hasThreadContext = false): PromptGuardResult {
    const normalized = prompt.trim();
    if (!normalized) {
      return { allowed: false, reason: OFF_TOPIC_USER_MESSAGE };
    }

    if (REFINEMENT_PATTERNS.some((pattern) => pattern.test(normalized))) {
      return { allowed: true };
    }

    if (hasThreadContext && normalized.length >= 10) {
      return { allowed: true };
    }

    const lower = normalized.toLowerCase();
    const hasEmailKeyword = EMAIL_KEYWORDS.some((keyword) =>
      lower.includes(keyword),
    );

    const matchesOffTopicPattern = OFF_TOPIC_PATTERNS.some((pattern) =>
      pattern.test(normalized),
    );

    if (matchesOffTopicPattern && !hasEmailKeyword) {
      return { allowed: false, reason: OFF_TOPIC_USER_MESSAGE };
    }

    if (GENERAL_QUESTION_PATTERN.test(normalized) && !hasEmailKeyword) {
      return { allowed: false, reason: OFF_TOPIC_USER_MESSAGE };
    }

    if (!hasEmailKeyword && !hasThreadContext) {
      return { allowed: false, reason: OFF_TOPIC_USER_MESSAGE };
    }

    return { allowed: true };
  }
}
