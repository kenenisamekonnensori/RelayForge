import { errorObject } from "bullmq";
import type { JoseTokenService } from "../infrastructure/jose.token.js";
import type { IRefreshTokenRepo } from "./ports/refreshToken.repository.js";
import type { TokenService } from "./ports/password-hasher.js";


export class RefreshAndAccessTokenService {

    private static readonly REFRESH_TTL_MS = 7 * 24 * 60 * 60 * 1000;
    constructor(
        private readonly repo: IRefreshTokenRepo,
        private readonly tokenService: TokenService,
    ) { }

    // issueing refesh token and access token for login and register
    async issueToken(userId: string) {

        const accessToken = await this.tokenService.issueAccessToken(userId);

        const { rawToken: refreshToken, tokenHash } = this.tokenService.generateOpaqueRefreshToken();
        const familyId = crypto.randomUUID()
        const expiresAt = new Date(Date.now() + RefreshAndAccessTokenService.REFRESH_TTL_MS);

        await this.repo.saveRefreshToken({
            user_id: userId,
            family_id: familyId,
            token_hash: tokenHash,
            expires_at: expiresAt
        })

        return { accessToken, refreshToken }
    }

    // for refreshing existing refresh token for logged in users 
    async updateToken(incomingRowToken: string) {
        const tokenHash = this.tokenService.hashToken(incomingRowToken);
        const storedToken = await this.repo.findRefreshTokenByHash(tokenHash);

        if (storedToken === null || storedToken.expires_at < new Date() || storedToken.is_revoked === true) {
            if (storedToken) await this.repo.revokeToken(storedToken.id!);

            throw new Error("Invalid or expired Refresh token");
        }


        if (storedToken.is_revoked) {
            await this.repo.revokeFamilyTree(storedToken.family_id);
            throw new Error("SECURITY ALERT: RefreshToken reuse detected. All session are revoked");
        }


        await this.repo.revokeToken(storedToken?.id!);

        const { rawToken: newRowToken, tokenHash: newTokenHash } = this.tokenService.generateOpaqueRefreshToken();
        const expiresAt = new Date(Date.now() + RefreshAndAccessTokenService.REFRESH_TTL_MS);

        await this.repo.saveRefreshToken({
            user_id: storedToken.user_id,
            family_id: storedToken.family_id,
            token_hash: newTokenHash,
            is_revoked: false,
            expires_at: expiresAt
        });

        const newAccessToken = this.tokenService.issueAccessToken(storedToken.user_id);

        return { accessToken: newAccessToken, refreshToken: newRowToken };
    }
};
