
export interface PasswordHassher {
    hash(plain: string): Promise<string>;
    verify(plain: string, hashed: string): Promise<boolean>;
}

export interface TokenService {
    issue(userId: string): string;
    verify(token: string): { userId: string } | null;
}