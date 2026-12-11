import type { FastifyReply, FastifyRequest } from "fastify";
import type { AuthService } from "../application/auth.services.js";
import type { AuthApi, UserAuthDTO } from "../application/auth.types.js";
import type { LoginDTO, RegisterDTO } from "./auth.schema.js";
import type { RefreshAndAccessTokenService } from "../application/refresh-token.js";


export class AuthController {
    constructor(
        private readonly service: AuthApi,
        private readonly refereshService: RefreshAndAccessTokenService
    ) { }

    register = async (
        req: FastifyRequest<{ Body: RegisterDTO }>,
        reply: FastifyReply
    ) => {
        const { user, accessToken, refreshToken } = await
            this.service.registerUser(req.body);

        reply.setCookie('refreshToken', refreshToken, {
            httpOnly: true,
            secure: process.env.NODE_ENV === 'production',
            sameSite: 'strict',
            path: '/api/auth/refresh',
            maxAge: 60 * 60 * 24 * 7, // 7 days
        });

        return reply.code(201).send({
            user,
            accessToken,
        });
    };

    login = async (
        req: FastifyRequest<{ Body: LoginDTO }>,
        reply: FastifyReply,
    ) => {
        const { user, accessToken, refreshToken } = await
            this.service.loginUser(req.body);

        reply.setCookie('refreshToken', refreshToken, {
            httpOnly: true,
            sameSite: 'strict',
            secure: process.env.NODE_ENV === 'production',
            path: '/api/auth/refresh',
            maxAge: 60 * 60 * 24 * 7, // 7 days
        })

        return reply.code(200).send({
            user,
            accessToken,
        })
    };

    refresh = async (
        request: FastifyRequest<{ Body: string }>,
        reply: FastifyReply
    ) => {
        const incomingToken = request.cookies.refreshToken;

        if (!incomingToken) {
            return reply.code(401).send({ error: "Missing refresh token" });
        }

        try {

            const { accessToken, refreshToken } = await this.refereshService.updateToken(incomingToken)

            reply.setCookie('refreshToken', refreshToken, {
                httpOnly: true,
                secure: process.env.NODE_ENV === 'production',
                sameSite: 'strict',
                path: '/api/auth/refresh',
                maxAge: 60 * 60 * 24 * 7, // 7 days
            })

            return reply.code(200).send({
                accessToken,
            })
        } catch (err: any) {
            // If a security breach / reuse is detected, clear the cookie immediately
            if (err.message === 'SECURITY ALERT') {
                reply.clearCookie('refreshToken', { path: '/api/auth/refresh' });
                return reply.code(403).send({ error: err.message });
            }
            return reply.code(401).send({ error: err.message });
        }
    }

}