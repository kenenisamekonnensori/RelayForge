import crypto from "node:crypto";
import { InvalidRefreshTokenError, RefreshTokenReuseError } from "../domain/auth.error.js";
import type { IRefreshTokenRepo } from "./ports/refreshToken.repository.js";
import type { TokenService } from "./ports/password-hasher.js";

export class RefreshAndAccessTokenService {
    private static readonly REFRESH_TTL_MS = 7 * 24 * 60 * 60 * 1000;

    constructor(
        private readonly repo: IRefreshTokenRepo,
        private readonly tokenService: TokenService,
    ) { }

    async issueToken(userId: string) {
        const accessToken = await this.tokenService.issueAccessToken(userId);
        const { rawToken: refreshToken, tokenHash } = this.tokenService.generateOpaqueRefreshToken();
        const familyId = crypto.randomUUID();
        const expiresAt = new Date(Date.now() + RefreshAndAccessTokenService.REFRESH_TTL_MS);

        await this.repo.saveRefreshToken({
            user_id: userId,
            family_id: familyId,
            token_hash: tokenHash,
            expires_at: expiresAt,
        });

        return { accessToken, refreshToken };
    }

    async updateToken(incomingRawToken: string) {
        const tokenHash = this.tokenService.hashToken(incomingRawToken);
        const storedToken = await this.repo.findRefreshTokenByHash(tokenHash);

        if (!storedToken) {
            throw new InvalidRefreshTokenError();
        }

        if (storedToken.is_revoked) {
            await this.repo.revokeFamilyTree(storedToken.family_id);
            throw new RefreshTokenReuseError();
        }

        if (storedToken.expires_at < new Date()) {
            await this.repo.revokeToken(storedToken.id);
            throw new InvalidRefreshTokenError();
        }

        const revoked = await this.repo.revokeToken(storedToken.id);
        if (!revoked) {
            await this.repo.revokeFamilyTree(storedToken.family_id);
            throw new RefreshTokenReuseError();
        }

        const { rawToken: newRawToken, tokenHash: newTokenHash } = this.tokenService.generateOpaqueRefreshToken();
        const expiresAt = new Date(Date.now() + RefreshAndAccessTokenService.REFRESH_TTL_MS);

        await this.repo.saveRefreshToken({
            user_id: storedToken.user_id,
            family_id: storedToken.family_id,
            token_hash: newTokenHash,
            is_revoked: false,
            expires_at: expiresAt,
        });

        const newAccessToken = await this.tokenService.issueAccessToken(storedToken.user_id);

        return { accessToken: newAccessToken, refreshToken: newRawToken };
    }

    async revokeByRawToken(incomingRawToken: string): Promise<void> {
        const tokenHash = this.tokenService.hashToken(incomingRawToken);
        const storedToken = await this.repo.findRefreshTokenByHash(tokenHash);
        if (storedToken && !storedToken.is_revoked) {
            await this.repo.revokeToken(storedToken.id);
        }
    }

    async revokeAllForUser(userId: string): Promise<void> {
        await this.repo.revokeAllUserTokens(userId);
    }
}
