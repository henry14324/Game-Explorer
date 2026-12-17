import { Service, computed, inject, signal} from '@angular/core';
import { AuthService, AuthResult, RegisterData  } from './auth.service';
import { ReviewService } from './review.service';

export interface GameCollection {
    name: string;
    gameIds: number[];
}

export interface UserSession {
    username: string;
    firstname: string;
    lastname: string;
}

export interface Review {
    gameId: number; //id of reviewed game.
    username: string; //username of user that reviewed game. with gameId, composite key
    review: string;
    rating: number; //stars out of five
    gameName: string;
}

//for updating user profile
export interface UpdatedUserProfile {
    username?: string;
    firstname?: string;
    lastname?: string;
    oldPassword?: string;
    newPassword?: string;
}

interface UserData {
    collections: GameCollection[];
    reviews: Review[];
}

const SESSION_KEY = 'gameexplorer_session';
const DATA_PREFIX = 'gameexplorer_data_';
export const FAVOURITES = 'Favourites';
export const LIBRARY = 'Library';
export const PLAYED = 'Played';

const emptyData = (): UserData => ({collections: [], reviews: []});
const sameName = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();


@Service()
export class UserSessionService {
    private auth = inject(AuthService);
    private reviews = inject(ReviewService);

    private _user = signal<UserSession | null>(this.getUserSession());
    readonly user = this._user.asReadonly();
    readonly isLoggedIn = computed(() => !!this._user()?.username);
    private _data = signal<UserData>(this.loadData(this._user()));

    constructor() {
    //keeps multiple tabs in sync, only fires in other tabs;
        window.addEventListener('storage', e => {
        if (e.key && e.key !== SESSION_KEY && !e.key.startsWith(DATA_PREFIX)) return;
        this._user.set(this.getUserSession());
        this._data.set(this.loadData(this._user()));
        });
    }

    async login(username: string, password: string): Promise<AuthResult> {
        const result = await this.auth.login(username, password);
        if (result.ok) {
            this.startSession(username);
            console.log("new user session " + username);
        }
        return result;
    }

    async register(data: RegisterData): Promise<AuthResult> {
        const result = await this.auth.register(data);
        if (result.ok) this.startSession(data.username);
        return result;
    }

    endSession() {
        try {
            localStorage.removeItem(SESSION_KEY);
            
        } catch {
            // :P
            console.log("failed to remove SESSION_KEY in endSession()");
        }

        console.log("ended user session");
        this._user.set(null);
        this._data.set(emptyData());
    }

    private startSession(username: string) {
        const profile = this.auth.getProfile(username);
        if (!profile) return;
        try {
            localStorage.setItem(SESSION_KEY, JSON.stringify(profile));
        } catch {
            // :P
            console.log("failed to add session in startSession()");
        }

        this._user.set(profile);
        this._data.set(this.loadData(profile));

    }
 
    private getUserSession(): UserSession | null {
        const saved = this.readJson<UserSession | null>(SESSION_KEY, null);
        if (!saved?.username) return null;

        const profile = this.auth.getProfile(saved.username);
        if (!profile) {
            try {
                localStorage.removeItem(SESSION_KEY);
            } catch {
                // :P
                console.log("failed to remove SESSION_KEY in getUserSession()");
            }
        }
        return profile ?? null;
    }

    //Need to be worked on as well as potentially updating auth service???
    async updateUserProfile(newProfile: UpdatedUserProfile): Promise<AuthResult> {
        const current = this._user();
        if (!current) return { ok: false, error: 'You need to be logged in.' };

        const result = await this.auth.updateUser(current.username, newProfile);
        if (!result.ok) return result;

        const profile = this.auth.getProfile(newProfile.username?.trim() || current.username);
        if (!profile) return { ok: false, error: 'Account not found.' };

        // A rename must carry the user's collections and reviews along
        if (profile.username !== current.username && !this.moveUserData(current.username, profile.username)) {
            await this.auth.updateUser(profile.username, { username: current.username }); // roll the rename back
            return { ok: false, error: 'Could not move your saved data to the new username.' };
        }

        try {
            localStorage.setItem(SESSION_KEY, JSON.stringify(profile));
        } catch {
            // :P
        }
        this._user.set(profile);
        this._data.set(this.loadData(profile));
        return { ok: true };
    }

    private moveUserData(oldName: string, newName: string): boolean {
        const oldKey = this.dataKey(oldName);
        const newKey = this.dataKey(newName);
        const keyChanged = oldKey !== newKey;

        try {
            if (keyChanged) {
                const raw = localStorage.getItem(oldKey);
                if (raw !== null) localStorage.setItem(newKey, raw); //duplicate user data into under new user key
            }
            if (!this.reviews.renameUser(oldName, newName)) throw new Error('reviews'); //migrate reviews under new username
            if (keyChanged) localStorage.removeItem(oldKey); //delete old version
            return true;
        } catch {
            if (keyChanged) {
                //rollback
                try { localStorage.removeItem(newKey) } catch { /* :P */} 
            }
            return false;
        }
    }

    getUserCollections(): GameCollection[] {
        return this._data().collections;
    }

    getUserCollection(name: string): GameCollection {
        return this._data().collections.find(c => sameName(c.name, name)) ?? { name: name.trim(), gameIds: [] }
    }

    updateUserCollection(list: GameCollection): boolean {
        const clean: GameCollection = { name: list.name.trim(), gameIds: [...new Set(list.gameIds)] };
        if (!clean.name) return false;

        const { collections } = this._data();
        const next = collections.some(c => sameName(c.name, clean.name))
                ? collections.map(c => (sameName(c.name, clean.name) ? clean : c))
                : [...collections, clean];
        return this.saveData({ ...this._data(), collections: next });
    }

    deleteUserCollection(name: string): boolean {
        const next = this._data().collections.filter(c => !sameName(c.name, name))
        return this.saveData({ ...this._data(), collections: next})
    }

    getUserLibrary(): GameCollection {
        return this.getUserCollection(LIBRARY);
    }

    updateUserLibrary(list: GameCollection): boolean {
        return this.updateUserCollection({ ...list, name: LIBRARY });
    }
    
    getUserFavourites(): GameCollection {
        return this.getUserCollection(FAVOURITES);
    }

    updateUserFavourites(list: GameCollection): boolean {
        return this.updateUserCollection({ ...list, name: FAVOURITES });
    }


    private dataKey(username: string): string {
        return DATA_PREFIX + encodeURIComponent(username.trim());
    }

    private loadData(user: UserSession | null): UserData {
        if (!user) return emptyData();
        const raw = this.readJson<Partial<UserData>>(this.dataKey(user.username), {});
        return {
            collections: Array.isArray(raw.collections) ? raw.collections : [],
            reviews: Array.isArray(raw.reviews) ? raw.reviews : []
        };
    }

    private saveData(next: UserData): boolean {
        const user = this._user();
        if (!user) return false;
        try {
            localStorage.setItem(this.dataKey(user.username), JSON.stringify(next));
        } catch {
            console.log("failed to save User data in saveData()");
            return false;
            // :P
        }

        this._data.set(next);
        return true;
    }

    private readJson<T>(key: string, fallback: T): T {
        try {
            const raw = localStorage.getItem(key);
            return raw ? (JSON.parse(raw) as T) : fallback;
        } catch {
            return fallback;
        }
    }
    


}
