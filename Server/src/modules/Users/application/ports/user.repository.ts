import type { CreateUserData, UserDTO, UserDTOWithPassword } from "../user.types.js";

export interface IUserRepository {
    insert(data: CreateUserData): Promise<UserDTO>;
    findByEmail(email: string): Promise<UserDTO | null>;
    findByEmailWithCredential(emai: string): Promise<UserDTOWithPassword | null>;
}