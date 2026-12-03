import type { FastifyPluginAsync } from "fastify";
import type { UsersApi } from "./application/user.types.js";
import { UserRepository } from "./infrastructure/user.repository.js";
import { UserService } from "./application/user.services.js";
import { buildUsersRoute } from "./presentation/index.js";


export interface UserModule {
    api: UsersApi
    routes: FastifyPluginAsync,
};

export function createUserModule(): UserModule {
    const repo = new UserRepository();
    const service = new UserService(repo);
    const routes = buildUsersRoute(service);

    return {
        api: service,
        routes,
    };
};