import { Service, computed, inject, signal} from '@angular/core';
import { AuthService, AuthResult, RegisterData  } from './auth.service';

export interface GameCollection {
    name: string;
    game_ids: number[];
}

export interface UserSession {
    username: string;
    firstname: string;
    lastname: string;
}

export interface Review {
    game_id: number; //id of reviewed game. max one review per game, so indexed by game_id.
    review: string;
    rating: number; //stars out of five
}

//for updating user profile
export interface UpdatedUserProfile {
    username: string;
    firstname: string;
    lastname: string;
    password?: string;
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
    async updateUserProfile(newProfile: UpdatedUserProfile): Promise<AuthResult>{
        return { ok: true };
    }

    getUserCollections(): GameCollection[] {
        return this._data().collections;
    }

    getUserCollection(name: string): GameCollection {
        return this._data().collections.find(c => sameName(c.name, name)) ?? { name: name.trim(), game_ids: [] }
    }

    updateUserCollection(list: GameCollection): boolean {
        const clean: GameCollection = { name: list.name.trim(), game_ids: [...new Set(list.game_ids)] };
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

    //replaces all reviews, allows for updating a review by collapsing to the last one added (most recent)
    updateUserReviews(list: Review[]): boolean {
        const byGame = new Map<number, Review>();
        for (const r of list) byGame.set(r.game_id, this.cleanReview(r));
        return this.saveData({ ...this._data(), reviews: [...byGame.values()] });
    }

    saveReview(review: Review): boolean {
        const clean = this.cleanReview(review);
        const rest = this._data().reviews.filter(r => r.game_id !== clean.game_id);
        const next = rest.length !== this._data().reviews.length
                ? this._data().reviews.map(r => (r.game_id === clean.game_id ? clean : r))
                : [...rest, clean];

        return this.saveData({ ...this._data(), reviews: next });
    }

    deleteReview(gameId: number): boolean {
        const next = this._data().reviews.filter(r => r.game_id !== gameId);
        return this.saveData({ ...this._data(), reviews: next });
    }

    private cleanReview(r: Review): Review {
        return {
        game_id: r.game_id,
        review: r.review.trim(),
        rating: Math.min(5, Math.max(0, Number(r.rating) || 0)),
        };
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
