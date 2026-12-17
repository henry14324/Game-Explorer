import { Service } from '@angular/core';
import * as bcrypt from 'bcryptjs';

export interface StoredUser {
  username: string;
  firstname: string;
  lastname: string;
  passwordHash: string;
}

export interface UserUpdate {
    username?: string;
    firstname?: string;
    lastname?: string;
    oldPassword?: string;
    newPassword?: string;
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


const USERS_KEY = 'gameexplorer_users';

@Service()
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

    async updateUser(currentUsername: string, changes: UserUpdate): Promise<AuthResult> {
        const users = this.readUsers();
        const key = this.normalize(currentUsername);
        const index = users.findIndex((u) => this.normalize(u.username) == key)

        if (index === -1) return { ok: false, error: 'Account not found'}

        const existing = users[index];
        const updated: StoredUser = {...existing};

        if (changes.firstname !== undefined) {
            const firstname = changes.firstname.trim();
            if (!firstname) return { ok: false, error: 'Firstname cannot be blank'}
            updated.firstname = firstname;
        }

        if (changes.lastname !== undefined) updated.lastname = changes.lastname;

        if (changes.username !== undefined) {
            const username = changes.username.trim();
            if (!username) return { ok: false, error: 'Username cannot be blank'}
            const taken = users.some((u, i) => i !== index && this.normalize(u.username) === this.normalize(username));
            if (taken) return { ok: false, error: 'That username is already taken.' };
            updated.username = username;
        }

        if (changes.newPassword) {
            if (!changes.oldPassword) {
                return { ok: false, error: 'Enter your current password to set a new one.' };
            }
            if (!(await this.verifyPassword(changes.oldPassword, existing.passwordHash))) {
                return { ok: false, error: 'Current password is incorrect.' };
            }
            if (changes.newPassword.length < 8) {
                return { ok: false, error: 'New password must be at least 8 characters.' };
            }
            if (/\s/.test(changes.newPassword)) {
                return { ok: false, error: 'New password cannot inlcude whitespace characters.'}
            }
            updated.passwordHash = await this.hashPassword(changes.newPassword); // hashed as typed
        }

        users[index] = updated;
        return this.writeUsers(users) ? { ok: true } : { ok: false, error: 'Could not save your changes.' };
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

    getProfile(username: string): { username: string; firstname: string; lastname: string } | null {
        const key = this.normalize(username);
        const u = this.readUsers().find(u => this.normalize(u.username) === key);
        return u ? { username: u.username, firstname: u.firstname, lastname: u.lastname } : null;
    }

    async login(username : string, password : string): Promise<AuthResult> {
        const u = this.readUsers().find(u => u.username === username.normalize());

        return u
            ? await this.verifyPassword(password, u.passwordHash) 
                ? {ok : true} 
                : {ok : false, error: 'Password incorrect'}
            : {ok : false, error: 'User not found'}
            
    }

    private normalize(username: string): string {
        return username.trim();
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