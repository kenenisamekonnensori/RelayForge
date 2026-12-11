
export class InvalidCredentialError extends Error {
    constructor() {
        super("Invalid email or password");
    }
}

export class UserAllReadyExist extends Error {
    constructor() {
        super("User already exists");
    }
}

export class InvalidRefreshTokenError extends Error {
    constructor(message = "Invalid or expired refresh token") {
        super(message);
    }
}

export class RefreshTokenReuseError extends Error {
    constructor() {
        super("SECURITY ALERT: Refresh token reuse detected. All sessions are revoked");
    }
}

