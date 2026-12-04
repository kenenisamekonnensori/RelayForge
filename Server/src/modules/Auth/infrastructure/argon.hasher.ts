import * as argon2 from "argon2";
import type { PasswordHassher } from "../application/ports/password-hasher.js";


export class Argon2Hasher implements PasswordHassher {
    async hash(plain: string): Promise<string> {
        return await argon2.hash(plain, {
            type: argon2.argon2id,
            memoryCost: 65536,
            timeCost: 3,
            parallelism: 1,
        })
    }

    async verify(plain: string, hashed: string): Promise<boolean> {

        try {
            return argon2.verify(plain, hashed);
        } catch {
            return false;
        }
    }
}