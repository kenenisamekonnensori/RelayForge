import type { FastifyReply, FastifyRequest, preHandlerHookHandler } from "fastify";
import type { TokenService } from "../application/ports/password-hasher.js";

declare module "fastify" {
    interface FastifyRequest {
        userId?: string;
    }
}

export function createRequireAuth(tokenService: TokenService): preHandlerHookHandler {
    return async (request: FastifyRequest, reply: FastifyReply) => {
        const authHeader = request.headers.authorization;
        if (!authHeader || !authHeader.startsWith("Bearer ")) {
            return reply.code(401).send({ message: "Missing or invalid authorization header" });
        }

        const token = authHeader.slice("Bearer ".length).trim();
        if (!token) {
            return reply.code(401).send({ message: "Missing access token" });
        }

        const payload = await tokenService.verifyAccessToken(token);
        if (!payload) {
            return reply.code(401).send({ message: "Invalid or expired access token" });
        }

        request.userId = payload.userId;
    };
}
