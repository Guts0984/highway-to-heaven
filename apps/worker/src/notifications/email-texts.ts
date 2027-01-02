import { AIRPORT_NAME, type Email } from '@hth/contracts';

interface EmailText {
  subject: string;
  text: string;
}

export function writeEmail(email: Email): EmailText {
  switch (email.template) {
    case 'verify-email':
      return writeVerifyEmail(email);
  }
}

function writeVerifyEmail({ language, link }: Email): EmailText {
  if (language === 'uk') {
    return {
      subject: 'Підтвердьте свою пошту',
      text: `Вітаємо в ${AIRPORT_NAME}!\n\nВідкрийте це посилання, щоб підтвердити пошту:\n${link}\n\nЯкщо ви не реєструвалися, не звертайте уваги на цей лист.`,
    };
  }
  return {
    subject: 'Confirm your email',
    text: `Welcome to ${AIRPORT_NAME}!\n\nOpen this link to confirm your email:\n${link}\n\nIf you didn't sign up, ignore this email.`,
  };
}
