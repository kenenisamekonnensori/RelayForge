import type { FastifyReply, FastifyRequest } from "fastify";
import type { AuthService } from "../application/auth.services.js";
import type { AuthApi, UserAuthDTO } from "../application/auth.types.js";
import type { RegisterDTO } from "./auth.schema.js";


export class AuthController {
    constructor(
        private readonly service: AuthApi
    ) { }

    register = async (
        req: FastifyRequest<{ Body: RegisterDTO }>,
        reply: FastifyReply
    ) => {
        const { user, accessToken } = await
            this.service.registerUser(req.body);
        return reply.code(201).send({ accessToken, user });
    }
}