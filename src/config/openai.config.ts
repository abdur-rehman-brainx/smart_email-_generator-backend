import { registerAs } from '@nestjs/config';

export default registerAs('openai', () => ({
  apiKey: process.env.OPENAI_API_KEY ?? '',
  modelDefault: process.env.MODEL_DEFAULT ?? 'gpt-4o-mini',
  temperature: parseFloat(process.env.OPENAI_TEMPERATURE ?? '0.5'),
  maxTokens: parseInt(process.env.OPENAI_MAX_TOKENS ?? '1024', 10),
}));
