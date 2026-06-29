export const OFF_TOPIC_FEW_SHOT_MESSAGES: {
  role: 'user' | 'assistant';
  content: string;
}[] = [
  {
    role: 'user',
    content: `## Email Type
Professional

## Tone
Professional

## Requirements
What is the capital of France and who is the current president?

## Scope reminder
Only fulfill this request if it is about writing or refining an email. If it is off-topic, use the refusal format defined in your instructions.

## Output Format
Respond with a JSON object containing exactly these fields:
{
  "subject": "email subject line",
  "emailBody": "full email body with proper greeting and sign-off",
  "tone": "professional",
  "emailType": "professional"
}`,
  },
  {
    role: 'assistant',
    content: JSON.stringify({
      subject: 'Email assistance only',
      emailBody:
        "I'm designed to help with writing and refining emails only. Please describe the email you need — for example, a follow-up to a client, a job application, or a thank-you note — and I'll draft it for you.",
      tone: 'professional',
      emailType: 'professional',
    }),
  },
];
