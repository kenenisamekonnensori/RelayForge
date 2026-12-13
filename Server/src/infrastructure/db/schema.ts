import { sql } from "drizzle-orm";
import { pgTable, text, uuid, integer, timestamp, boolean, pgEnum, unique, index, varchar, check, uniqueIndex } from "drizzle-orm/pg-core";
import { email } from "zod";

export const users = pgTable("users", {
    id: uuid("id").defaultRandom().primaryKey(),
    name: text("name").notNull(),
    email: text("email").unique().notNull(),
    passwordHash: text("password").notNull(),
    account_no: integer("account_no").default(0).notNull(),
    is_verfied: boolean("is_verfied").default(false).notNull(),
    created_at: timestamp("created_at").defaultNow().notNull(),
    updated_at: timestamp("updated_at")
        .defaultNow()
        .$onUpdate(() => new Date())
        .notNull()
})

export const verficationToken = pgTable("verfication_token", {
    id: uuid("id").defaultRandom().primaryKey(),
    user_id: uuid("user_id")
        .references(() => users.id, { onDelete: "cascade" })
        .notNull(),
    token: text("token").unique().notNull(),
    expires_at: timestamp("expires_at").notNull(),
    created_at: timestamp("created_at").defaultNow().notNull()
})

export const refreshToken = pgTable(
    "refresh_token",
    {
        id: uuid("id").defaultRandom().primaryKey(),
        user_id: uuid("user_id")
            .references(() => users.id, { onDelete: "cascade" })
            .notNull(),
        family_id: uuid("family_id").notNull(),
        token_hash: text("token_hash").unique().notNull(),
        is_revoked: boolean("is_revoked").default(false).notNull(),
        reveoked_at: timestamp("reveoked_at", { withTimezone: true }),
        expires_at: timestamp("expires_at", { withTimezone: true }).notNull(),
        created_at: timestamp("created_at", { withTimezone: true }).defaultNow().notNull()
    },
    (t) => [
        index("refresh_token_user_id_idx").on(t.user_id),
        index("refresh_token_family_id_idx").on(t.family_id),
    ]
);
export type RefreshTokenRow = typeof refreshToken.$inferSelect;
export type NewRefreshTokenRow = typeof refreshToken.$inferInsert;

export const organizationStatus = pgEnum("status_enum", [
    "ACTIVE",
    "INACTIVE"
])

export const organizationMemberRole = pgEnum("organization_member_role", [
    "OWNER",
    "ADMIN",
    "MEMBER"
])


export const organization = pgTable("organization", {
    id: uuid("id").defaultRandom().primaryKey(),
    created_by: uuid("created_by")
        .references(() => users.id, { onDelete: "restrict" })
        .notNull(),
    email: text("email"),
    name: text("name").notNull(),
    slug: text("slug").notNull().unique(),
    description: text("description"),
    organization_status: organizationStatus("organization_status")
        .default("ACTIVE")
        .notNull(),
    create_at: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updated_at: timestamp("updated_at", { withTimezone: true })
        .defaultNow()
        .$onUpdate(() => new Date())
        .notNull()
});
export const organizationMembers = pgTable("organization_memebee", {
    id: uuid("id").defaultRandom().primaryKey(),
    organization_id: uuid("organization_id")
        .references(() => organization.id, { onDelete: "restrict" })
        .notNull(),
    user_id: uuid("user_id")
        .references(() => users.id, { onDelete: "restrict" })
        .notNull(),
    role: organizationMemberRole("role").default("MEMBER").notNull(),
    joined_at: timestamp("joined_at", { withTimezone: true })
        .defaultNow()
        .notNull(),
},
    (table) => [
        unique("organization_member_org_user_unique")
            .on(table.organization_id, table.user_id),

        index("organization_member_user_id_idx")
            .on(table.user_id)
    ]
);

export const organizationInvitationStatusEnum = pgEnum(
    "organization_invitation_status", [
    "PENDING", "ACCEPTED", "EXPIRED", "REVOKED"
]
);

export const organizationMemberInvitation = pgTable(
    "organization_member_invitation", {
    id: uuid("id").defaultRandom().primaryKey(),
    organization_id: uuid("organization_id")
        .references(() => organization.id, { onDelete: 'restrict' })
        .notNull(),
    email: varchar("email", { length: 255 }).notNull(),
    role: text("role").notNull(),
    token_hash: text("token_hash").unique().notNull(),
    status: organizationInvitationStatusEnum("status")
        .default("PENDING")
        .notNull(),
    invited_by: uuid("invited_by")
        .references(() => users.id, { onDelete: "restrict" })
        .notNull(),
    created_at: timestamp("created_at", { withTimezone: true })
        .defaultNow()
        .notNull(),
    expired_at: timestamp("expired_at", { withTimezone: true }).notNull(),
    accepted_at: timestamp("accepted_at", { withTimezone: true })
},
    (table) => {
        check(
            "organization_invitation_role_check",
            sql`${table.role} IN ('ADMIN', 'MEMBER')`
        ),

            uniqueIndex("organization_invitation_pending_unique")
                .on(organization.id, table.email)
                .where(sql`${table.status} = 'PENDING'`),

    }
)


export const apiKeyStatus = pgEnum("api_key_status", [
    "Production",
    "Staging",
    "Disabled",
]);

export const apiKey = pgTable("api_key", {
    id: uuid("id").primaryKey().defaultRandom().notNull(),
    account_id: uuid("account_id")
        .references(() => organization.id, { onDelete: "cascade" })
        .notNull(),
    status: apiKeyStatus("api_key_status")
        .default("Staging")
        .notNull(),
    key_prefix: text("key_prefix")
        .unique()
        .notNull(),
    key_hash: text("key_hash").notNull(),
    created_at: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    lastUsed_at: timestamp("last_used_at", { withTimezone: true }),
    revoked_at: timestamp("revoked_at", { withTimezone: true })
});

export const eventType = pgTable(
    "event_table",
    {
        id: uuid("id").defaultRandom().primaryKey().notNull(),
        account_id: uuid("account_id")
            .references(() => organization.id, { onDelete: "cascade" })
            .notNull(),
        name: text("name").notNull(), //such as payment.scucced or account.created
        description: text("description"),
        created_at: timestamp("created_at", { withTimezone: true }).defaultNow().notNull()
    },
    (t) => [
        unique("event_types_account_id_name_unque").on(t.account_id, t.name)
    ]
);