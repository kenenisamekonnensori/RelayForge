import type { CreateUserData, User } from "../user.types.js";

export interface IUserRepository {
    insert(data: CreateUserData): Promise<User>;
    findByEmail(email: string): Promise<User | null>;
}