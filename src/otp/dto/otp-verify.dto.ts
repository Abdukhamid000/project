import z from 'zod';
import { OtpSendDto } from './otp-send.dto.js';

export const OtpVerifyDto = OtpSendDto.extend({
  code: z
    .string()
    .length(6)
    .regex(/^\d{6}$/),
}).meta({
  description: 'OTP verification DTO',
  example: { phone: '+998950350114', code: '123456' },
});

export type OtpVerifyDtoType = z.infer<typeof OtpVerifyDto>;
