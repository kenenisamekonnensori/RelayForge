import type { UsersApi } from "../../Users/index.js";
import { InvalidCredentialError, UserAllReadyExist } from "../domain/auth.error.js";
import {
    loginUserSchema,
    registerUserSchema,
    type AuthApi,
    type LoginInput,
    type RegisterInput,
    type UserAuthDTO,
} from "./auth.types.js";
import type { PasswordHasher } from "./ports/password-hasher.js";
import type { RefreshAndAccessTokenService } from "./refresh-token.js";

export class AuthService implements AuthApi {
    constructor(
        private readonly user: UsersApi,
        private readonly hasher: PasswordHasher,
        private readonly token: RefreshAndAccessTokenService,
    ) { }

    async registerUser(input: RegisterInput): Promise<UserAuthDTO> {
        const parsedInput = registerUserSchema.parse(input);
        const { password, ...userData } = parsedInput;

        const userExist = await this.user.findByEmail(parsedInput.email);
        if (userExist) {
            throw new UserAllReadyExist();
        }

        const passwordHash = await this.hasher.hash(password);
        const user = await this.user.createUser({
            ...userData,
            passwordHash,
        });

        const { accessToken, refreshToken } = await this.token.issueToken(user.id);

        return {
            user,
            accessToken,
            refreshToken,
        };
    }

    async loginUser(input: LoginInput): Promise<UserAuthDTO> {
        const parsedInput = loginUserSchema.parse(input);
        const existingUser = await this.user.findByEmailWithCredential(parsedInput.email);

        if (!existingUser) {
            throw new InvalidCredentialError();
        }

        const { password: _, ...user } = existingUser;
        const isValidPassword = await this.hasher.verify(parsedInput.password, existingUser.password);

        if (!isValidPassword) {
            throw new InvalidCredentialError();
        }

        const { accessToken, refreshToken } = await this.token.issueToken(existingUser.id);

        return {
            user,
            accessToken,
            refreshToken,
        };
    }
}
