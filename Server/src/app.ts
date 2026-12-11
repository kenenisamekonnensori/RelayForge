import fastify from "fastify";
import { createUserModule } from "./modules/Users/users.module.js";
import { EmailAlreadyInUseError } from "./modules/Users/index.js";
import fastifyCookie from "@fastify/cookie";

export function buildAPP() {
    const app = fastify({ logger: true });

    const users = createUserModule()

    app.register(fastifyCookie);
    app.register(users.routes, { prefix: '/users' });

    app.setErrorHandler((err, _req, reply) => {
        if (err instanceof EmailAlreadyInUseError) {
            return reply.code(409).send({ message: err.message });
        }

        reply.send(err);
    })

    return app;
}