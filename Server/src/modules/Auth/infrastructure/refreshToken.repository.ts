import { and, eq, isNull } from "drizzle-orm";
import { Database } from "../../../infrastructure/db/client.js";
import { refreshToken, type NewRefreshTokenRow, type RefreshTokenRow } from "../../../infrastructure/db/schema.js";
import type { IRefreshTokenRepo } from "../application/ports/refreshToken.repository.js";
import type { UUID } from "node:crypto";


export class RefreshTokenRepo implements IRefreshTokenRepo {

    constructor(
        private db = Database
    ) { };

    async saveRefreshToken(tokenData: NewRefreshTokenRow): Promise<void> {
        const [row] = await this.db
            .insert(refreshToken)
            .values(tokenData)
            .returning()

        if (!row) {
            throw new Error("Failed to save new Refresh token")
        }
    }

    async findRefreshTokenByHash(tokenHash: string): Promise<RefreshTokenRow | null> {
        const [row] = await this.db
            .select()
            .from(refreshToken)
            .where(eq(refreshToken.token_hash, tokenHash))

        return row ?? null
    }

    async revokeToken(tokenId: UUID): Promise<void> {
        await this.db
            .update(refreshToken)
            .set({
                is_revoked: true,
                reveoked_at: new Date()
            })
            .where(
                and(
                    eq(refreshToken.id, tokenId),
                    isNull(refreshToken.reveoked_at)
                )
            )
    };

    async revokeFamilyTree(familyId: UUID): Promise<void> {
        await this.db
            .update(refreshToken)
            .set({
                is_revoked: true,
                reveoked_at: new Date()
            })
            .where(
                and(
                    eq(refreshToken.family_id, familyId),
                    isNull(refreshToken.reveoked_at)
                )
            )
    }


}