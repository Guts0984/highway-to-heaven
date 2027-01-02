import { randomUUID } from 'node:crypto';
import { createDatabase, emailLog } from '@hth/backend-core';
import type { Email } from '@hth/contracts';
import { afterAll, beforeEach, expect, inject, it, vi } from 'vitest';
import { EmailLogRepository } from '../../src/notifications/email-log.repository.js';
import { SendEmailHandler } from '../../src/notifications/send-email.handler.js';
import { SmtpEmailSender } from '../../src/notifications/smtp-email-sender.js';

const { db, close } = createDatabase(inject('databaseUrl'));
const email: Email = {
  to: 'anna@example.com',
  language: 'uk',
  template: 'verify-email',
  link: 'https://example.com/verify',
};
const sender = { send: vi.fn(async () => {}) };
const handler = new SendEmailHandler(new EmailLogRepository(db), sender);

beforeEach(async () => {
  sender.send.mockReset();
  await db.delete(emailLog);
});
afterAll(() => close());

it('sends one email when the job runs twice', async () => {
  const jobId = randomUUID();
  await handler.handle(email, jobId);
  await handler.handle(email, jobId);

  expect(sender.send).toHaveBeenCalledTimes(1);
});

it('sends one email when the job runs twice at the same moment', async () => {
  const jobId = randomUUID();
  await Promise.all([handler.handle(email, jobId), handler.handle(email, jobId)]);

  expect(sender.send).toHaveBeenCalledTimes(1);
});

it('tries again after the mail server failed', async () => {
  const jobId = randomUUID();
  sender.send.mockRejectedValueOnce(new Error('no answer'));

  await expect(handler.handle(email, jobId)).rejects.toThrow('no answer');
  await handler.handle(email, jobId);

  expect(sender.send).toHaveBeenCalledTimes(2);
  expect(await db.select().from(emailLog)).toHaveLength(1);
});

it('delivers to a real mail server', async () => {
  const mailpit = inject('mailpitUrl');
  await fetch(`${mailpit}/api/v1/messages`, { method: 'DELETE' });

  await new SendEmailHandler(
    new EmailLogRepository(db),
    new SmtpEmailSender(inject('smtpUrl')),
  ).handle(email, randomUUID());

  const inbox = await fetch(`${mailpit}/api/v1/messages`);
  expect(await inbox.json()).toMatchObject({
    messages: [
      expect.objectContaining({
        Subject: 'Підтвердьте свою пошту',
        To: [expect.objectContaining({ Address: 'anna@example.com' })],
      }),
    ],
  });
});

it('keeps the address out of the error when the mail server is down', async () => {
  const sending = new SmtpEmailSender('smtp://127.0.0.1:1').send({
    to: 'anna@example.com',
    subject: 'Hello',
    text: 'Hello',
  });

  await expect(sending).rejects.toThrow('The mail server did not take the email: ESOCKET');
});
