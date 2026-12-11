import type { FastifyPluginAsync } from "fastify";
import type { UsersApi } from "../Users/index.js";
import { Argon2Hasher } from "./infrastructure/argon.hasher.js";
import { JoseTokenService } from "./infrastructure/jose.token.js";
import { AuthService } from "./application/auth.services.js";
import { buildAuthRoutes } from "./presentation/index.js";
import { RefreshAndAccessTokenService } from "./application/refresh-token.js";
import { RefreshTokenRepo } from "./infrastructure/refreshToken.repository.js";


export interface AuthModuleDep {
    users: UsersApi,
    jwtSecret: string,
    jwtExpire: string,
}


export interface AuthModule {
    routes: FastifyPluginAsync,
    token: RefreshAndAccessTokenService
}

export function createAuthModule({ users, jwtSecret, jwtExpire }: AuthModuleDep): AuthModule {

    const hasher = new Argon2Hasher();
    const tokenService = new JoseTokenService(jwtSecret, jwtExpire)
    const refereshTokenRepo = new RefreshTokenRepo();
    const tokens = new RefreshAndAccessTokenService(refereshTokenRepo, tokenService);
    const services = new AuthService(users, hasher, tokens);
    const routes = buildAuthRoutes(services, tokens);

    return {
        routes,
        token: tokens
    }

}