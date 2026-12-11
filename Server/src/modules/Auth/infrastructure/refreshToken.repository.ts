import { and, eq, isNull } from "drizzle-orm";
import { Database } from "../../../infrastructure/db/client.js";
import { refreshToken, type NewRefreshTokenRow, type RefreshTokenRow } from "../../../infrastructure/db/schema.js";
import type { IRefreshTokenRepo } from "../application/ports/refreshToken.repository.js";

export class RefreshTokenRepo implements IRefreshTokenRepo {
    constructor(
        private db = Database
    ) { }

    async saveRefreshToken(tokenData: NewRefreshTokenRow): Promise<void> {
        const [row] = await this.db
            .insert(refreshToken)
            .values(tokenData)
            .returning();

        if (!row) {
            throw new Error("Failed to save new Refresh token");
        }
    }

    async findRefreshTokenByHash(tokenHash: string): Promise<RefreshTokenRow | null> {
        const [row] = await this.db
            .select()
            .from(refreshToken)
            .where(eq(refreshToken.token_hash, tokenHash))
            .limit(1);

        return row ?? null;
    }

    async revokeToken(tokenId: string): Promise<boolean> {
        const [updated] = await this.db
            .update(refreshToken)
            .set({
                is_revoked: true,
                reveoked_at: new Date(),
            })
            .where(
                and(
                    eq(refreshToken.id, tokenId),
                    eq(refreshToken.is_revoked, false),
                    isNull(refreshToken.reveoked_at),
                )
            )
            .returning({ id: refreshToken.id });

        return Boolean(updated);
    }

    async revokeFamilyTree(familyId: string): Promise<void> {
        await this.db
            .update(refreshToken)
            .set({
                is_revoked: true,
                reveoked_at: new Date(),
            })
            .where(
                and(
                    eq(refreshToken.family_id, familyId),
                    eq(refreshToken.is_revoked, false),
                    isNull(refreshToken.reveoked_at),
                )
            );
    }

    async revokeAllUserTokens(userId: string): Promise<void> {
        await this.db
            .update(refreshToken)
            .set({
                is_revoked: true,
                reveoked_at: new Date(),
            })
            .where(
                and(
                    eq(refreshToken.user_id, userId),
                    eq(refreshToken.is_revoked, false),
                    isNull(refreshToken.reveoked_at),
                )
            );
    }
}
