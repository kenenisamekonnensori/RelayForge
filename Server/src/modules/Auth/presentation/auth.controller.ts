import type { FastifyReply, FastifyRequest } from "fastify";
import type {} from "@fastify/cookie";
import type { AuthApi } from "../application/auth.types.js";
import type { RefreshAndAccessTokenService } from "../application/refresh-token.js";
import { InvalidRefreshTokenError, RefreshTokenReuseError } from "../domain/auth.error.js";
import type { LoginDTO, RegisterDTO } from "./auth.schema.js";

const REFRESH_COOKIE_NAME = "refreshToken";
const REFRESH_COOKIE_PATH = "/api/auth";
const REFRESH_COOKIE_MAX_AGE_SEC = 60 * 60 * 24 * 7;

export class AuthController {
    constructor(
        private readonly service: AuthApi,
        private readonly refreshService: RefreshAndAccessTokenService,
    ) { }

    private setRefreshCookie(reply: FastifyReply, refreshToken: string) {
        reply.setCookie(REFRESH_COOKIE_NAME, refreshToken, {
            httpOnly: true,
            secure: process.env.NODE_ENV === "production",
            sameSite: "strict",
            path: REFRESH_COOKIE_PATH,
            maxAge: REFRESH_COOKIE_MAX_AGE_SEC,
        });
    }

    private clearRefreshCookie(reply: FastifyReply) {
        reply.clearCookie(REFRESH_COOKIE_NAME, {
            path: REFRESH_COOKIE_PATH,
        });
    }

    register = async (
        req: FastifyRequest<{ Body: RegisterDTO }>,
        reply: FastifyReply,
    ) => {
        const { user, accessToken, refreshToken } = await this.service.registerUser(req.body);
        this.setRefreshCookie(reply, refreshToken);

        return reply.code(201).send({
            user,
            accessToken,
        });
    };

    login = async (
        req: FastifyRequest<{ Body: LoginDTO }>,
        reply: FastifyReply,
    ) => {
        const { user, accessToken, refreshToken } = await this.service.loginUser(req.body);
        this.setRefreshCookie(reply, refreshToken);

        return reply.code(200).send({
            user,
            accessToken,
        });
    };

    refresh = async (
        request: FastifyRequest,
        reply: FastifyReply,
    ) => {
        const incomingToken = request.cookies[REFRESH_COOKIE_NAME];
        if (!incomingToken) {
            return reply.code(401).send({ message: "Missing refresh token" });
        }

        try {
            const { accessToken, refreshToken } = await this.refreshService.updateToken(incomingToken);
            this.setRefreshCookie(reply, refreshToken);

            return reply.code(200).send({
                accessToken,
            });
        } catch (err) {
            if (err instanceof RefreshTokenReuseError) {
                this.clearRefreshCookie(reply);
                return reply.code(403).send({ message: err.message });
            }
            if (err instanceof InvalidRefreshTokenError) {
                this.clearRefreshCookie(reply);
                return reply.code(401).send({ message: err.message });
            }
            throw err;
        }
    };

    logout = async (
        request: FastifyRequest,
        reply: FastifyReply,
    ) => {
        const incomingToken = request.cookies[REFRESH_COOKIE_NAME];
        if (incomingToken) {
            await this.refreshService.revokeByRawToken(incomingToken);
        }
        this.clearRefreshCookie(reply);

        return reply.code(204).send();
    };

    logoutAll = async (
        request: FastifyRequest,
        reply: FastifyReply,
    ) => {
        if (!request.userId) {
            return reply.code(401).send({ message: "Unauthorized" });
        }
        await this.refreshService.revokeAllForUser(request.userId);
        this.clearRefreshCookie(reply);

        return reply.code(204).send();
    };
}
