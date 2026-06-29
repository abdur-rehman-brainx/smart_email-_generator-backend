import { PromptBuilderService } from './prompt-builder.service';
import { EmailType, Tone } from '../../common/constants/email.constants';

describe('PromptBuilderService', () => {
  let service: PromptBuilderService;

  beforeEach(() => {
    service = new PromptBuilderService();
  });

  it('should build system prompt', () => {
    expect(service.buildSystemPrompt()).toContain('ONLY helps users write');
  });

  it('should build user prompt with sections', () => {
    const prompt = service.buildUserPrompt({
      prompt: 'Write about project delay',
      emailType: EmailType.PROFESSIONAL,
      tone: Tone.FORMAL,
      model: undefined,
    });

    expect(prompt).toContain('## Email Type');
    expect(prompt).toContain('## Tone');
    expect(prompt).toContain('## Requirements');
    expect(prompt).toContain('Write about project delay');
    expect(prompt).toContain('"subject"');
  });

  it('should include few-shot examples in messages', () => {
    const messages = service.buildMessages({
      prompt: 'Apply for software job',
      emailType: EmailType.JOB_APPLICATION,
      tone: Tone.PROFESSIONAL,
      useFewShot: true,
    });

    expect(messages.length).toBeGreaterThan(2);
    expect(messages[0].role).toBe('system');
    expect(messages[messages.length - 1].role).toBe('user');
  });

  it('should include scope constraints in user prompt', () => {
    const prompt = service.buildUserPrompt({
      prompt: 'Write about project delay',
      emailType: EmailType.PROFESSIONAL,
      tone: Tone.FORMAL,
      model: undefined,
    });

    expect(prompt).toContain('Scope reminder');
  });

  it('should include off-topic few-shot example in messages', () => {
    const messages = service.buildMessages({
      prompt: 'Apply for software job',
      emailType: EmailType.JOB_APPLICATION,
      tone: Tone.PROFESSIONAL,
      useFewShot: false,
    });

    expect(messages.some((m) => m.content.includes('capital of France'))).toBe(true);
  });

  it('should include continuity instructions for follow-up prompts', () => {
    const prompt = service.buildUserPrompt(
      {
        prompt: 'Send a team meeting reminder',
        emailType: EmailType.PROFESSIONAL,
        tone: Tone.FORMAL,
        model: undefined,
      },
      true,
    );

    expect(prompt).toContain('Conversation continuity');
    expect(prompt).toContain('Preserve sender details');
  });

  it('should include thread context in messages', () => {
    const messages = service.buildMessages(
      {
        prompt: 'Send a team meeting reminder',
        emailType: EmailType.PROFESSIONAL,
        tone: Tone.FORMAL,
        useFewShot: false,
      },
      [
        { role: 'user', content: 'My name is Abdur Rehman at Brainx' },
        {
          role: 'assistant',
          content: JSON.stringify({
            subject: 'Intro',
            emailBody: 'Best regards, Abdur Rehman, Brainx',
          }),
        },
      ],
    );

    expect(messages.some((m) => m.content.includes('Abdur Rehman'))).toBe(true);
    expect(messages[messages.length - 1].content).toContain('Conversation continuity');
  });

  it('should adjust temperature by tone', () => {
    expect(service.getTemperatureForTone(Tone.FORMAL, 0.7)).toBeLessThanOrEqual(0.35);
    expect(service.getTemperatureForTone(Tone.PERSUASIVE, 0.7)).toBeLessThanOrEqual(0.65);
  });
});
