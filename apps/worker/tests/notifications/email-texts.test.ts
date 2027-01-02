import { expect, it } from 'vitest';
import { writeEmail } from '../../src/notifications/email-texts.js';

it.each([
  ['en', 'Confirm your email'],
  ['uk', 'Підтвердьте свою пошту'],
] as const)('writes the email in %s', (language, subject) => {
  const link = 'https://example.com/verify?token=1';
  const email = writeEmail({
    to: 'anna@example.com',
    language,
    template: 'verify-email',
    link,
  });

  expect(email.subject).toBe(subject);
  expect(email.text).toContain(link);
});
