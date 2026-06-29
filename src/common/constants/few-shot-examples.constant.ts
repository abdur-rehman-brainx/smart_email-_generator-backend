import { EmailType } from './email.constants';

export interface FewShotExample {
  emailType: EmailType;
  subject: string;
  body: string;
}

export const FEW_SHOT_EXAMPLES: FewShotExample[] = [
  {
    emailType: EmailType.PROFESSIONAL,
    subject: 'Project Update - Q2 Deliverables',
    body: `Dear Sarah,

I hope this message finds you well. I am writing to provide an update on our Q2 deliverables.

We have successfully completed the initial phase of the project and are on track to meet our deadline of June 30th. The team has addressed all feedback from the last review session.

Please let me know if you would like to schedule a brief call to discuss the next steps.

Best regards,
John Smith`,
  },
  {
    emailType: EmailType.JOB_APPLICATION,
    subject: 'Application for Senior Software Engineer Position',
    body: `Dear Hiring Manager,

I am writing to express my interest in the Senior Software Engineer position at TechCorp. With over 5 years of experience in full-stack development, I am confident in my ability to contribute to your team.

In my current role, I have led the development of microservices architecture serving 2M+ users daily. I am particularly drawn to TechCorp's commitment to innovation and would welcome the opportunity to discuss how my skills align with your needs.

Thank you for considering my application. I look forward to hearing from you.

Sincerely,
Jane Doe`,
  },
  {
    emailType: EmailType.FOLLOW_UP,
    subject: 'Following Up on Our Meeting',
    body: `Hi Michael,

I wanted to follow up on our conversation from last Tuesday regarding the partnership proposal.

As discussed, I have attached the revised terms document for your review. Please let me know if you have any questions or if you would like to schedule a follow-up call.

Looking forward to your response.

Best,
Alex`,
  },
];
