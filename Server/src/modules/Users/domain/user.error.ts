
export class EmailAlreadyInUseError extends Error {
    constructor(
        public readonly email: string
    ) {
        super(`Email already in use: ${email}`);
        this.name = "EmailAlreadyInUseError";
    }
};