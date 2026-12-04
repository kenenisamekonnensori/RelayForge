
export interface PasswordHassher {
    hash(plain: string): Promise<string>;
    verify(plain: string, hashed: string): Promise<boolean>;
}

export interface TokenService {
    issue(userId: string): Promise<string>;
    verify(token: string): Promise<{ userId: string } | null>;
}