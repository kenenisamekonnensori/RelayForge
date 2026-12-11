import type { FastifyPluginAsync, preHandlerHookHandler } from "fastify";
import type { UsersApi } from "../Users/index.js";
import type { TokenService } from "./application/ports/password-hasher.js";
import { AuthService } from "./application/auth.services.js";
import { RefreshAndAccessTokenService } from "./application/refresh-token.js";
import { Argon2Hasher } from "./infrastructure/argon.hasher.js";
import { JoseTokenService } from "./infrastructure/jose.token.js";
import { RefreshTokenRepo } from "./infrastructure/refreshToken.repository.js";
import { createRequireAuth } from "./presentation/auth.middleware.js";
import { buildAuthRoutes } from "./presentation/index.js";

export interface AuthModuleDep {
    users: UsersApi;
    jwtSecret: string;
    jwtExpire: string;
}

export interface AuthModule {
    routes: FastifyPluginAsync;
    token: TokenService;
    refreshService: RefreshAndAccessTokenService;
    requireAuth: preHandlerHookHandler;
}

export function createAuthModule({ users, jwtSecret, jwtExpire }: AuthModuleDep): AuthModule {
    const hasher = new Argon2Hasher();
    const tokenService = new JoseTokenService(jwtSecret, jwtExpire);
    const refreshTokenRepo = new RefreshTokenRepo();
    const refreshService = new RefreshAndAccessTokenService(refreshTokenRepo, tokenService);
    const services = new AuthService(users, hasher, refreshService);
    const requireAuth = createRequireAuth(tokenService);
    const routes = buildAuthRoutes(services, refreshService, requireAuth);

    return {
        routes,
        token: tokenService,
        refreshService,
        requireAuth,
    };
}
