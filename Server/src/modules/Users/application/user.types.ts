import { z } from "zod";

// export const createUserSchema = z.object({
//     email: z.string().email().transform((e) => e.toLowerCase()),
//     name: z.string().min(1),
//     passwordHash: z.string()
// });

export type CreateUserInput = {
    email: string;
    name: string;
    passwordHash: string;

}

export type CreateUserData = CreateUserInput;
// export type CreateUserInput = z.input<typeof createUserSchema>;
// export type CreateUserData = z.output<typeof createUserSchema>;

export type UserDTO = {
    id: string;
    name: string;
    email: string;
    createdAt: Date;
}

export type UserDTOWithPassword = {
    id: string,
    name: string,
    email: string,
    password: string,
    createdAt: Date,
}

export interface UsersApi {
    createUser(input: CreateUserInput): Promise<UserDTO>;
    findByEmail(email: string): Promise<UserDTO | null>;
    findById(id: string): Promise<UserDTO | null>;
    findByEmailWithCredential(email: string): Promise<UserDTOWithPassword | null>;
}