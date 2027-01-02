export interface RateLimit {
  name: string;
  times: number;
  seconds: number;
}

const MINUTE = 60;
const HOUR = 60 * MINUTE;

export const RATE_LIMITS = {
  failedLoginPerEmailAndIp: { name: 'login', times: 5, seconds: 15 * MINUTE },
  signUpPerIp: { name: 'sign-up', times: 5, seconds: HOUR },
  passwordResetPerEmail: { name: 'password-reset', times: 3, seconds: HOUR },
} as const satisfies Record<string, RateLimit>;
