import type { FastifyPluginAsync } from "fastify";
import { AuthController } from "./auth.controller.js";
import { LoginSchema, RegisterSchema } from "./auth.schema.js";
import type { AuthApi } from "../application/auth.types.js";
import type { RefreshAndAccessTokenService } from "../application/refresh-token.js";

export function buildAuthRoutes(auth: AuthApi, refereshService: RefreshAndAccessTokenService): FastifyPluginAsync {

    const controllers = new AuthController(auth, refereshService);

    return async (app) => {
        app.post("/register", {
            schema: { body: RegisterSchema },
            config: { rateLimit: { max: 5, timeWindow: "15minutes" } },
            handler: controllers.register
        });

        app.post("/login", {
            schema: { body: LoginSchema },
            config: { rateLimit: { max: 5, timeWindow: "15minutes" } },
            handler: controllers.login
        });

        app.post("/refresh", {
            schema: {},
            config: { rateLimit: { max: 5, timeWindow: "15minutes" } },
            handler: controllers.refresh
        });
    };
}