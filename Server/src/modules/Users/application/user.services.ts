import { EmailAlreadyInUseError } from "../domain/user.error.js";
import type { IUserRepository } from "./ports/user.repository.js";
import { type CreateUserInput, type UserDTO, type UserDTOWithPassword, type UsersApi } from "./user.types.js";

export class UserService implements UsersApi {

    constructor(
        private readonly repo: IUserRepository
    ) { }

    async createUser(input: CreateUserInput): Promise<UserDTO> {

        // const data = createUserSchema.parse(input);

        const normalizedEmail = input.email.toLocaleLowerCase();

        const existing = await this.repo.findByEmail(normalizedEmail);
        if (existing) throw new EmailAlreadyInUseError(normalizedEmail);

        return await this.repo.insert({
            ...input,
            email: normalizedEmail,
        });

    }

    async findByEmail(email: string): Promise<UserDTO | null> {

        const user = await this.repo.findByEmail(email);
        return user
    }

    async findById(id: string): Promise<UserDTO | null> {
        return null;
    }

    async findByEmailWithCredential(email: string): Promise<UserDTOWithPassword | null> {
        const user = await this.repo.findByEmailWithCredential(email);

        return user
    }
}