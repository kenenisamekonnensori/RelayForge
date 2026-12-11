import type { FastifyPluginAsync, preHandlerHookHandler } from "fastify";
import type { AuthApi } from "../application/auth.types.js";
import type { RefreshAndAccessTokenService } from "../application/refresh-token.js";
import { AuthController } from "./auth.controller.js";
import { LoginSchema, RegisterSchema } from "./auth.schema.js";

export function buildAuthRoutes(
    auth: AuthApi,
    refreshService: RefreshAndAccessTokenService,
    requireAuth: preHandlerHookHandler,
): FastifyPluginAsync {
    const controllers = new AuthController(auth, refreshService);

    return async (app) => {
        app.post("/register", {
            schema: { body: RegisterSchema },
            handler: controllers.register,
        });

        app.post("/login", {
            schema: { body: LoginSchema },
            handler: controllers.login,
        });

        app.post("/refresh", {
            handler: controllers.refresh,
        });

        app.post("/logout", {
            handler: controllers.logout,
        });

        app.post("/logout-all", {
            preHandler: [requireAuth],
            handler: controllers.logoutAll,
        });
    };
}
