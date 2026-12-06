export interface OtpSender {
  send(to: string, code: string): Promise<void>;
  readonly channel: 'sms' | 'telegram';
}

export const OTP_SENDER = Symbol('OTP_SENDER');
