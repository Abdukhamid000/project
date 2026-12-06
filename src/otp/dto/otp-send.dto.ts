import z from 'zod';

export const OtpSendDto = z
  .object({
    phone: z
      .string()
      .regex(/^\+998\d{9}$/, { error: 'Invalid phone number format' }),
  })
  .meta({
    description: 'OTP send DTO',
    example: { phone: '+998950350114' },
  });

export type OtpSendDtoType = z.infer<typeof OtpSendDto>;
