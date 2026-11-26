import { pgTable, text, serial, uuid, integer, timestamp, boolean } from "drizzle-orm/pg-core";

export const users = pgTable("users", {
    id: uuid("id").defaultRandom().primaryKey(),
    name: text("name").notNull(),
    email: text("email").unique().notNull(),
    password: text("password").notNull(),
    account_no: integer("account_no").default(0).notNull(),
    is_verfied: boolean("is_verfied").default(false).notNull(),
    created_at: timestamp("created_at").defaultNow().notNull(),
    updated_at: timestamp("updated_at")
        .defaultNow()
        .$onUpdate(() => new Date())
        .notNull()
})

export const verficationToken = pgTable("verfication_token", {
    id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
    userId: uuid("id")
        .references(() => users.id, { onDelete: "cascade" })
        .notNull(),
    token: text("token").unique().notNull(),
    expires_at: timestamp("expires_at").notNull(),
    created_at: timestamp("created_at").defaultNow().notNull()
})