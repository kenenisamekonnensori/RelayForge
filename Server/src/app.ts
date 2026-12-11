import fastify from "fastify";
import fastifyCookie from "@fastify/cookie";
import {
    hasZodFastifySchemaValidationErrors,
    serializerCompiler,
    validatorCompiler,
} from "fastify-type-provider-zod";
import {
    createAuthModule,
    InvalidCredentialError,
    InvalidRefreshTokenError,
    RefreshTokenReuseError,
    UserAllReadyExist,
} from "./modules/Auth/index.js";
import { EmailAlreadyInUseError } from "./modules/Users/index.js";
import { createUserModule } from "./modules/Users/users.module.js";

export interface BuildAppOptions {
    jwtSecret?: string;
    jwtExpire?: string;
}

export function buildAPP(options: BuildAppOptions = {}) {
    const jwtSecret = options.jwtSecret ?? process.env.JWT_SECRET;
    if (!jwtSecret) {
        throw new Error("JWT_SECRET environment variable is required");
    }
    const jwtExpire = options.jwtExpire ?? process.env.JWT_EXPIRES_IN ?? "15m";

    const app = fastify({ logger: true });

    app.setValidatorCompiler(validatorCompiler);
    app.setSerializerCompiler(serializerCompiler);

    const users = createUserModule();
    const auth = createAuthModule({
        users: users.api,
        jwtSecret,
        jwtExpire,
    });

    app.register(fastifyCookie);
    app.register(users.routes, { prefix: "/api/users" });
    app.register(auth.routes, { prefix: "/api/auth" });

    app.setErrorHandler((err, _req, reply) => {
        if (hasZodFastifySchemaValidationErrors(err)) {
            return reply.code(400).send({
                message: "Validation failed",
                errors: err.validation,
            });
        }

        if (err instanceof EmailAlreadyInUseError || err instanceof UserAllReadyExist) {
            return reply.code(409).send({ message: err.message });
        }

        if (err instanceof InvalidCredentialError || err instanceof InvalidRefreshTokenError) {
            return reply.code(401).send({ message: err.message });
        }

        if (err instanceof RefreshTokenReuseError) {
            return reply.code(403).send({ message: err.message });
        }

        return reply.send(err);
    });

    return app;
}
