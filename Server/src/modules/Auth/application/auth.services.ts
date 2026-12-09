import type { CreateUserInput, UserDTO, UsersApi } from "../../Users/index.js";
import { InvalidCredentialError, UserAllReadyExist } from "../domain/auth.error.js";
import type { AuthApi, LoginInput, RegisterInput, UserAuthDTO } from "./auth.types.js";
import type { PasswordHasher, TokenService } from "./ports/password-hasher.js";
import type { RefreshAndAccessTokenService } from "./refresh-token.js";


export class AuthService implements AuthApi {

    constructor(
        private readonly user: UsersApi,
        private readonly hasher: PasswordHasher,
        private readonly token: RefreshAndAccessTokenService,
    ) { }
    async registerUser(input: RegisterInput): Promise<UserAuthDTO> {

        const { password, ...userData } = input

        const userExist = await this.user.findByEmail(input.email);

        if (userExist) {
            throw new UserAllReadyExist();
        };

        const passwordHash = await this.hasher.hash(password);

        const user = await this.user.createUser({
            ...userData,
            passwordHash
        })

        const { accessToken, refreshToken } = await this.token.issueToken(user.id);


        return {
            user,
            accessToken,
            refreshToken
        }
    }

    async loginUser(input: LoginInput): Promise<UserAuthDTO> {

        const existingUser = await this.user.findByEmailWithCredential(input.email);

        if (!existingUser) {
            throw new InvalidCredentialError()
        }

        const { password: _, ...user } = existingUser;

        const isValidPassword = this.hasher.verify(input.password, existingUser.password)

        if (!isValidPassword) {
            throw new InvalidCredentialError;
        };

        const { accessToken, refreshToken } = await this.token.issueToken(existingUser.id);

        return {
            user,
            accessToken,
            refreshToken,
        }
    }
}