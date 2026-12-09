import { Injectable } from '@angular/core';
import * as bcrypt from 'bcryptjs';

export interface StoredUser {
  username: string;
  firstname: string;
  lastname: string;
  passwordHash: string;
}

export interface RegisterData {
  username: string;
  firstname: string;
  lastname: string;
  password: string;
}

export interface AuthResult {
  ok: boolean;
  error?: string;
}

const USERS_KEY = 'playerdex_users';

@Injectable({ providedIn: 'root' })
export class AuthService {
    usernameTaken(username : string): boolean {
        const key = this.normalize(username);
        return this.readUsers().some(u => this.normalize(u.username) === key);
    }

    async hashPassword(password: string): Promise<string> {
        const saltRounds = 10;
        const hash = bcrypt.hash(password, saltRounds);
        return hash;
    }

    async verifyPassword(password: string, hash: string): Promise<boolean> {
        return await bcrypt.compare(password, hash);
    }

    async register(data: RegisterData): Promise<AuthResult> {
        if (this.usernameTaken(data.username)) {
            return { ok: false, error: 'That username is already taken.' };
        }
        const users = this.readUsers();
        users.push({
            username: data.username.trim(),
            firstname: data.firstname.trim(),
            lastname: data.lastname.trim(),
            passwordHash: (await this.hashPassword(data.password.trim())).valueOf(), //bcrypt hash
        });
        return this.writeUsers(users)
            ? { ok: true }
            : { ok: false, error: 'Could not save user' };
    }

    async login(username : string, password : string): Promise<AuthResult> {
        const u = this.readUsers().find(u => u.username === username);

        return u
            ? await this.verifyPassword(password, u.passwordHash) 
                ? {ok : true} 
                : {ok : false, error: 'Password incorrect'}
            : {ok : false, error: 'User not found'}
            
    }

    private normalize(username: string): string {
        return username.trim().toLowerCase();
        }

    private writeUsers(users: StoredUser[]): boolean {
        try {
            localStorage.setItem(USERS_KEY, JSON.stringify(users));
            return true;
        } catch {
            return false;
        }
    }

    private readUsers(): StoredUser[] {
        try {
            const raw = localStorage.getItem(USERS_KEY);
            return raw ? (JSON.parse(raw) as StoredUser[]) : [];
        } catch {
            return [];
        }
    }
}