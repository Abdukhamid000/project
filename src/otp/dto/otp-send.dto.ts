import z from 'zod/v4';

export const OtpSendDto = z
  .object({
    phone: z.e164({ error: 'Invalid phone number format' }),
  })
  .meta({
    description: 'OTP send DTO',
    example: { phone: '+998950350114' },
  });

export type OtpSendDtoType = z.infer<typeof OtpSendDto>;
