import type { FastifyPluginAsync } from "fastify";
import type { UserDTO, UsersApi } from "../application/user.types.js";


export function buildUsersRoute(users: UsersApi): FastifyPluginAsync {
    return async (app) => {
        app.get<{ Params: { id: string } }>("/:id", async (req, reply) => {
            const user = await users.findById(req.params.id);
            if (!user) return reply.code(401)
                .send({ message: "No user found for this id" });

            return user;
        });
    };
};