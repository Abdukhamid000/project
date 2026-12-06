import { z } from 'zod';

export const createUserSchema = z.object({
  email: z.email().nullable().optional(),
  name: z.string().max(255).min(1),
  phone: z
    .string()
    .regex(/^\+\d{9}$/, 'Phone must start with + followed by 9 digits'),
});

export type CreateUserDto = z.infer<typeof createUserSchema>;
