import type { UUID } from "node:crypto"
import type { RefreshTokenRow, NewRefreshTokenRow } from "../../../../infrastructure/db/schema.js"

export interface IRefreshTokenRepo {
    saveRefreshToken(tokenData: NewRefreshTokenRow): Promise<void>
    findRefreshTokenByHash(tokenHash: string): Promise<RefreshTokenRow | null>
    revokeToken(tokenId: string): Promise<void>;
    revokeFamilyTree(familyId: string): Promise<void>
}