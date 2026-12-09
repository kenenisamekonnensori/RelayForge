
export class InvalidCredentialError extends Error {
    constructor() {
        super("Invalid email or password")
    }
};

export class UserAllReadyExist extends Error {
    constructor() {
        super("User already Exists")
    }
};

