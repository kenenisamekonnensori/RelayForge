import { EmailAlreadyInUseError } from "../domain/user.error.js";
import type { IUserRepository } from "./ports/user.repository.js";
import { createUserSchema, type CreateUserInput, type UserDTO, type UsersApi } from "./user.types.js";

export class UserService implements UsersApi {

    constructor(
        private readonly repo: IUserRepository
    ) { }

    async createUser(input: CreateUserInput): Promise<UserDTO> {

        const data = createUserSchema.parse(input);

        const existing = await this.repo.findByEmail(data.email);
        if (existing) throw new EmailAlreadyInUseError(data.email);

        return await this.repo.insert(data);

    }

    async findByEmail(email: string): Promise<UserDTO | null> {

        const user = await this.repo.findByEmail(email);
        return user
    }

    async findById(id: string): Promise<UserDTO | null> {
        return null;
    }
}