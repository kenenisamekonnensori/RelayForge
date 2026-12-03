import type { CreateUserData, UserDTO } from "../user.types.js";

export interface IUserRepository {
    insert(data: CreateUserData): Promise<UserDTO>;
    findByEmail(email: string): Promise<UserDTO | null>;
}