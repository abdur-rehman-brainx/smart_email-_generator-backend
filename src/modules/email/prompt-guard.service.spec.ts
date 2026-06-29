import { PromptGuardService } from './prompt-guard.service';

describe('PromptGuardService', () => {
  let service: PromptGuardService;

  beforeEach(() => {
    service = new PromptGuardService();
  });

  it('should allow email drafting prompts', () => {
    expect(
      service.validatePrompt(
        'Write a professional follow-up email to a client after our sales meeting',
      ).allowed,
    ).toBe(true);
  });

  it('should allow refinement prompts in a thread', () => {
    expect(service.validatePrompt('Make it shorter and more formal', true).allowed).toBe(
      true,
    );
  });

  it('should block general knowledge questions', () => {
    const result = service.validatePrompt('What is the capital of France?');
    expect(result.allowed).toBe(false);
    expect(result.reason).toContain('only helps with writing');
  });

  it('should block code generation requests', () => {
    expect(
      service.validatePrompt('Write a Python script to scrape websites').allowed,
    ).toBe(false);
  });

  it('should allow email that mentions a general topic', () => {
    expect(
      service.validatePrompt(
        'Write an email to my team explaining what machine learning is in simple terms',
      ).allowed,
    ).toBe(true);
  });
});
