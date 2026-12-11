
import type { CreateUserInput, UserDTO } from "../../Users/index.js";
import { email, z } from 'zod';
export const registerUserSchema = z.object({
    name: z.string().min(1),
    email: z.string().email().transform((e) => e.toLocaleLowerCase()),
    password: z.string().min(6).max(128)
});

export type RegisterInput = z.input<typeof registerUserSchema>;


export const loginUserSchema = z.object({
    email: z.string().email().transform((e) => e.toLocaleLowerCase()),
    password: z.string().min(6).max(128)
})

export type LoginInput = z.infer<typeof loginUserSchema>;

export type UserAuthDTO = {
    user: UserDTO,
    accessToken: string,
    refreshToken: string,
}

export interface AuthApi {
    registerUser(input: RegisterInput): Promise<UserAuthDTO>;
    loginUser(input: LoginInput): Promise<UserAuthDTO>;
}
