import { email, z } from 'zod';


export const RegisterSchema = z.object({
    name: z.string().min(1),
    email: z.string().email().transform((e) => e.toLowerCase()),
    password: z.string().min(6),
});

export type RegisterDTO = z.infer<typeof RegisterSchema>;
