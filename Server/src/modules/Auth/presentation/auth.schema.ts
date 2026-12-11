import {
    loginUserSchema,
    registerUserSchema,
    type LoginInput,
    type RegisterInput,
} from "../application/auth.types.js";

export const RegisterSchema = registerUserSchema;
export type RegisterDTO = RegisterInput;

export const LoginSchema = loginUserSchema;
export type LoginDTO = LoginInput;
