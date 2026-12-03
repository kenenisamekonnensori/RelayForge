import type { CreateUserData, UserDTO } from "../application/user.types.js";
import { Database } from "../../../infrastructure/db/client.js";
import { users } from "../../../infrastructure/db/schema.js";
import { eq } from "drizzle-orm";
import type { IUserRepository } from "../application/ports/user.repository.js";

type userRow = typeof users.$inferSelect;

export class UserRepository implements IUserRepository {

    constructor(private db = Database) { }

    async insert(data: CreateUserData): Promise<UserDTO> {
        const [row] = await this.db
            .insert(users)
            .values(data)
            .returning();

        if (!row) throw new Error("failed to insert user");

        return this.toDomain(row);
    }

    async findByEmail(email: string): Promise<UserDTO | null> {
        const [row] = await this.db
            .select()
            .from(users)
            .where(eq(users.email, email))
            .limit(1)

        return row ? this.toDomain(row) : null;
    }

    private toDomain(row: userRow): UserDTO {
        return {
            id: row.id,
            email: row.email,
            name: row.name,
            createdAt: row.created_at,
        }
    }
}