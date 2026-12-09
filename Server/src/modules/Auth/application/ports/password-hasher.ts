
export interface PasswordHasher {
    hash(plain: string): Promise<string>;
    verify(plain: string, hashed: string): Promise<boolean>;
}

export interface TokenService {
    issueAccessToken(userId: string): Promise<string>;
    verifyAccessToken(token: string): Promise<{ userId: string } | null>;
    generateOpaqueRefreshToken(): { rawToken: string, tokenHash: string };
    hashToken(rawToken: string): string;
}