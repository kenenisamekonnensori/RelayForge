import { describe, expect, it } from "vitest";
import fastify from "fastify";
import fastifyCookie from "@fastify/cookie";
import { serializerCompiler, validatorCompiler } from "fastify-type-provider-zod";
import crypto from "node:crypto";
import type { NewRefreshTokenRow, RefreshTokenRow } from "../../../infrastructure/db/schema.js";
import type { CreateUserData, UserDTO, UsersApi } from "../../Users/index.js";
import type { UserDTOWithPassword } from "../../Users/application/user.types.js";
import { AuthService } from "../application/auth.services.js";
import type { IRefreshTokenRepo } from "../application/ports/refreshToken.repository.js";
import { RefreshAndAccessTokenService } from "../application/refresh-token.js";
import {
    InvalidCredentialError,
    InvalidRefreshTokenError,
    RefreshTokenReuseError,
    UserAllReadyExist,
} from "../domain/auth.error.js";
import { Argon2Hasher } from "../infrastructure/argon.hasher.js";
import { JoseTokenService } from "../infrastructure/jose.token.js";
import { createRequireAuth } from "../presentation/auth.middleware.js";
import { buildAuthRoutes } from "../presentation/index.js";

class InMemoryUsersApi implements UsersApi {
    private users: Array<UserDTOWithPassword> = [];

    async createUser(input: CreateUserData): Promise<UserDTO> {
        const user: UserDTOWithPassword = {
            id: crypto.randomUUID(),
            name: input.name,
            email: input.email.toLowerCase(),
            password: input.passwordHash,
            createdAt: new Date(),
        };
        this.users.push(user);
        const { password: _, ...dto } = user;
        return dto;
    }

    async findByEmail(email: string): Promise<UserDTO | null> {
        const found = this.users.find((u) => u.email === email.toLowerCase());
        if (!found) return null;
        const { password: _, ...dto } = found;
        return dto;
    }

    async findByEmailWithCredential(email: string): Promise<UserDTOWithPassword | null> {
        return this.users.find((u) => u.email === email.toLowerCase()) ?? null;
    }

    async findById(id: string): Promise<UserDTO | null> {
        const found = this.users.find((u) => u.id === id);
        if (!found) return null;
        const { password: _, ...dto } = found;
        return dto;
    }
}

class InMemoryRefreshTokenRepo implements IRefreshTokenRepo {
    public rows: RefreshTokenRow[] = [];

    async saveRefreshToken(tokenData: NewRefreshTokenRow): Promise<void> {
        this.rows.push({
            id: tokenData.id ?? crypto.randomUUID(),
            user_id: tokenData.user_id,
            family_id: tokenData.family_id,
            token_hash: tokenData.token_hash,
            is_revoked: tokenData.is_revoked ?? false,
            reveoked_at: tokenData.reveoked_at ?? null,
            expires_at: tokenData.expires_at,
            created_at: tokenData.created_at ?? new Date(),
        });
    }

    async findRefreshTokenByHash(tokenHash: string): Promise<RefreshTokenRow | null> {
        return this.rows.find((r) => r.token_hash === tokenHash) ?? null;
    }

    async revokeToken(tokenId: string): Promise<boolean> {
        const row = this.rows.find((r) => r.id === tokenId && !r.is_revoked && r.reveoked_at === null);
        if (!row) return false;
        row.is_revoked = true;
        row.reveoked_at = new Date();
        return true;
    }

    async revokeFamilyTree(familyId: string): Promise<void> {
        for (const row of this.rows) {
            if (row.family_id === familyId && !row.is_revoked) {
                row.is_revoked = true;
                row.reveoked_at = new Date();
            }
        }
    }

    async revokeAllUserTokens(userId: string): Promise<void> {
        for (const row of this.rows) {
            if (row.user_id === userId && !row.is_revoked) {
                row.is_revoked = true;
                row.reveoked_at = new Date();
            }
        }
    }
}

function createTestHarness() {
    const usersApi = new InMemoryUsersApi();
    const hasher = new Argon2Hasher();
    const tokenService = new JoseTokenService("super-secret-test-key-32-chars!!", "15m");
    const refreshRepo = new InMemoryRefreshTokenRepo();
    const refreshService = new RefreshAndAccessTokenService(refreshRepo, tokenService);
    const authService = new AuthService(usersApi, hasher, refreshService);
    const requireAuth = createRequireAuth(tokenService);

    const app = fastify();
    app.setValidatorCompiler(validatorCompiler);
    app.setSerializerCompiler(serializerCompiler);
    app.register(fastifyCookie);
    app.register(buildAuthRoutes(authService, refreshService, requireAuth), { prefix: "/api/auth" });
    app.setErrorHandler((err, _req, reply) => {
        if (err instanceof UserAllReadyExist) return reply.code(409).send({ message: err.message });
        if (err instanceof InvalidCredentialError) return reply.code(401).send({ message: err.message });
        return reply.send(err);
    });

    return { app, usersApi, hasher, tokenService, refreshRepo, refreshService, authService };
}

describe("Auth module", () => {
    it("registers a user, hashes password, normalizes email, and issues tokens", async () => {
        const { authService, tokenService } = createTestHarness();

        const res = await authService.registerUser({
            name: "Alice",
            email: "Alice@Example.com",
            password: "password123",
        });

        expect(res.user.email).toBe("alice@example.com");
        expect((res.user as Record<string, unknown>).password).toBeUndefined();
        expect(typeof res.accessToken).toBe("string");
        expect(typeof res.refreshToken).toBe("string");

        const verified = await tokenService.verifyAccessToken(res.accessToken);
        expect(verified).toEqual({ userId: res.user.id });

        await expect(
            authService.registerUser({
                name: "Alice 2",
                email: "ALICE@example.com",
                password: "password123",
            }),
        ).rejects.toBeInstanceOf(UserAllReadyExist);
    });

    it("logs in with valid credentials and rejects invalid ones", async () => {
        const { authService } = createTestHarness();

        await authService.registerUser({
            name: "Bob",
            email: "bob@example.com",
            password: "secret-password",
        });

        const loggedIn = await authService.loginUser({
            email: "BOB@example.com",
            password: "secret-password",
        });

        expect(loggedIn.user.email).toBe("bob@example.com");
        expect((loggedIn.user as Record<string, unknown>).password).toBeUndefined();

        await expect(
            authService.loginUser({ email: "bob@example.com", password: "wrong-password" }),
        ).rejects.toBeInstanceOf(InvalidCredentialError);
    });

    it("rotates refresh tokens and revokes family tree on reuse", async () => {
        const { refreshService, refreshRepo } = createTestHarness();

        const first = await refreshService.issueToken("user-1");
        const rotated = await refreshService.updateToken(first.refreshToken);

        expect(typeof rotated.accessToken).toBe("string");
        expect(rotated.refreshToken).not.toBe(first.refreshToken);
        expect(refreshRepo.rows).toHaveLength(2);
        expect(refreshRepo.rows[0]?.is_revoked).toBe(true);
        expect(refreshRepo.rows[1]?.is_revoked).toBe(false);

        // Reusing the already-rotated first token must revoke the whole family
        await expect(refreshService.updateToken(first.refreshToken)).rejects.toBeInstanceOf(
            RefreshTokenReuseError,
        );
        expect(refreshRepo.rows.every((r) => r.is_revoked)).toBe(true);
    });

    it("rejects expired refresh tokens", async () => {
        const { refreshService, refreshRepo, tokenService } = createTestHarness();
        const { rawToken, tokenHash } = tokenService.generateOpaqueRefreshToken();

        await refreshRepo.saveRefreshToken({
            user_id: "user-1",
            family_id: crypto.randomUUID(),
            token_hash: tokenHash,
            expires_at: new Date(Date.now() - 1000),
        });

        await expect(refreshService.updateToken(rawToken)).rejects.toBeInstanceOf(
            InvalidRefreshTokenError,
        );
    });

    it("handles HTTP register, login, refresh rotation, reuse 403, logout, and logout-all", async () => {
        const { app } = createTestHarness();

        const regRes = await app.inject({
            method: "POST",
            url: "/api/auth/register",
            payload: { name: "Carol", email: "carol@example.com", password: "password123" },
        });
        expect(regRes.statusCode).toBe(201);
        const regBody = regRes.json();
        expect(regBody.accessToken).toBeTypeOf("string");
        expect(regBody.refreshToken).toBeUndefined();
        const regCookie = regRes.cookies.find((c) => c.name === "refreshToken");
        expect(regCookie?.httpOnly).toBe(true);
        expect(regCookie?.path).toBe("/api/auth");

        const loginRes = await app.inject({
            method: "POST",
            url: "/api/auth/login",
            payload: { email: "carol@example.com", password: "password123" },
        });
        expect(loginRes.statusCode).toBe(200);
        const loginCookie = loginRes.cookies.find((c) => c.name === "refreshToken");
        expect(loginCookie?.value).toBeTruthy();

        const refreshRes = await app.inject({
            method: "POST",
            url: "/api/auth/refresh",
            cookies: { refreshToken: loginCookie!.value },
        });
        expect(refreshRes.statusCode).toBe(200);
        const rotatedCookie = refreshRes.cookies.find((c) => c.name === "refreshToken");
        expect(rotatedCookie?.value).toBeTruthy();
        expect(rotatedCookie?.value).not.toBe(loginCookie!.value);

        // Reuse old cookie -> 403
        const reuseRes = await app.inject({
            method: "POST",
            url: "/api/auth/refresh",
            cookies: { refreshToken: loginCookie!.value },
        });
        expect(reuseRes.statusCode).toBe(403);

        // logout-all requires Bearer accessToken
        const unauthLogoutAll = await app.inject({
            method: "POST",
            url: "/api/auth/logout-all",
        });
        expect(unauthLogoutAll.statusCode).toBe(401);

        const authLogoutAll = await app.inject({
            method: "POST",
            url: "/api/auth/logout-all",
            headers: { authorization: `Bearer ${refreshRes.json().accessToken}` },
        });
        expect(authLogoutAll.statusCode).toBe(204);

        const logoutRes = await app.inject({
            method: "POST",
            url: "/api/auth/logout",
            cookies: { refreshToken: rotatedCookie!.value },
        });
        expect(logoutRes.statusCode).toBe(204);
    });
});
