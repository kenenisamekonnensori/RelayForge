import type { FastifyPluginAsync } from "fastify";
import { AuthController } from "./auth.controller.js";
import { RegisterSchema } from "./auth.schema.js";
import type { AuthApi } from "../application/auth.types.js";

export function buildAuthRoutes(auth: AuthApi): FastifyPluginAsync {

    const controllers = new AuthController(auth);

    return async (app) => {
        app.post("/register", {
            schema: { body: RegisterSchema },
            config: { rateLimit: { max: 5, timeWindow: "15minutes" } },
            handler: controllers.register
        })
    }
}