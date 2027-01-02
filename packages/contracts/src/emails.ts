export type Language = 'en' | 'uk';

export interface Email {
  to: string;
  language: Language;
  template: 'verify-email';
  link: string;
}
