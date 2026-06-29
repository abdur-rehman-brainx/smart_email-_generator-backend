export enum EmailType {
  PROFESSIONAL = 'professional',
  BUSINESS = 'business',
  JOB_APPLICATION = 'job_application',
  FOLLOW_UP = 'follow_up',
  CUSTOMER_SUPPORT = 'customer_support',
  COMPLAINT = 'complaint',
  THANK_YOU = 'thank_you',
  MEETING_REQUEST = 'meeting_request',
  CUSTOM = 'custom',
}

export enum Tone {
  FORMAL = 'formal',
  CASUAL = 'casual',
  FRIENDLY = 'friendly',
  PROFESSIONAL = 'professional',
  PERSUASIVE = 'persuasive',
  APOLOGETIC = 'apologetic',
}

export enum AiModel {
  GPT_4O_MINI = 'gpt-4o-mini',
  GPT_4 = 'gpt-4',
}

/** Max prior chat messages (user + assistant pairs) sent as thread context */
export const THREAD_CONTEXT_MESSAGE_LIMIT = 6;

export { SYSTEM_PROMPT } from './prompt.constants';
