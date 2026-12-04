import type { CreateUserInput, UserDTO } from "../../Users/index.js";
import type { AuthApi, RegisterInput } from "./auth.types.js";


export class AuthService implements AuthApi {
    async registerUser(input: RegisterInput): Promise<UserDTO> {
        return null as any
    }
}