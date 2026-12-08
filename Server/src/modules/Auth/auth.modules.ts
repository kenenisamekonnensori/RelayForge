import type { FastifyPluginAsync } from "fastify";
import type { UsersApi } from "../Users/index.js";
import { Argon2Hasher } from "./infrastructure/argon.hasher.js";
import { JoseTokenService } from "./infrastructure/jose.token.js";
import { AuthService } from "./application/auth.services.js";
import { buildAuthRoutes } from "./presentation/index.js";


export interface AuthModuleDep {
    users: UsersApi,
    jwtSecret: string,
    jwtExpire: string,
}


export interface AuthModule {
    routes: FastifyPluginAsync,
    token: JoseTokenService
}

export function createAuthModule({ users, jwtSecret, jwtExpire }: AuthModuleDep): AuthModule {
    const hasher = new Argon2Hasher();
    const tokens = new JoseTokenService(jwtSecret, jwtExpire);
    const services = new AuthService(users, hasher, tokens);
    const routes = buildAuthRoutes(services);

    return {
        routes,
        token: tokens
    }

}