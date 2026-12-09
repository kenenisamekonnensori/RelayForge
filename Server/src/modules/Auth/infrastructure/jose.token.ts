import { jwtVerify, SignJWT } from "jose";
import type { TokenService } from "../application/ports/password-hasher.js";
import crypto from "node:crypto"

export class JoseTokenService implements TokenService {
    private readonly secretKey: Uint8Array;

    constructor(
        private readonly secret: string,
        private readonly expiresIn: string,
    ) {
        this.secretKey = new TextEncoder().encode(secret);
    }
    async issueAccessToken(userId: string): Promise<string> {

        return await new SignJWT({ sub: userId })
            .setProtectedHeader({ alg: "HS256" })
            .setIssuedAt()
            .setExpirationTime(this.expiresIn)
            .sign(this.secretKey);
    };

    async verifyAccessToken(token: string): Promise<{ userId: string } | null> {
        try {
            const { payload } = await jwtVerify(token, this.secretKey, {
                algorithms: ["HS256"]
            })

            if (!payload.sub || typeof payload.sub !== 'string') {
                return null;
            }

            return { userId: payload.sub };
        } catch {
            return null;
        };
    };

    generateOpaqueRefreshToken(): { rawToken: string; tokenHash: string; } {
        const rawToken = crypto.randomBytes(40).toString("hex");
        const tokenHash = crypto.createHash('sha256').update(rawToken).digest('hex');
        return { rawToken, tokenHash };
    }

    hashToken(rawToken: string): string {
        return crypto.createHash('sha256').update(rawToken).digest('hex');
    }
};