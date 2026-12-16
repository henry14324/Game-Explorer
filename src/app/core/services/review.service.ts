import { Service, signal } from '@angular/core';


export interface Review {
    gameId: number; //id of reviewed game.
    username: string; //username of user that reviewed game. with gameId, composite key
    review: string;
    rating: number; //stars out of five
    gameName: string;
}

const sameUser = (a: string, b: string) => a.trim() === b.trim();

const REVIEWS_KEY = 'gameexplorer_reviews';
@Service()
export class ReviewService {
    private readonly _reviews = signal<Review[]>(this.load());

    constructor() {
        // Keep other tabs in sync (this event only fires in the OTHER tabs)
        window.addEventListener('storage', (e) => {
        if (e.key === null || e.key === REVIEWS_KEY) this._reviews.set(this.load());
        });
    }
    
    getReviewsByUsername(username: string): Review[] {
        return this._reviews().filter((r) => sameUser(r.username, username));
    }

    getReviewsByGame(gameId: number): Review[] {
        return this._reviews().filter((r) => r.gameId === gameId);
    }

    renameUser(oldName: string, newName: string): boolean {
        const next = this._reviews().map((r) =>
            sameUser(r.username, oldName) ? { ...r, username: newName.trim() } : r,
        );
        return this.save(next);
    }

    getReview(username: string, gameId: number): Review | null {
        return this._reviews().find((r) => r.gameId === gameId && sameUser(r.username, username)) ?? null;
    }

    /** Creates a new review if one doesn't exist, updates an existing one */
    updateReview(review: Review): boolean {
        const clean = this.cleanReview(review);
        if (!clean.username || !Number.isFinite(clean.gameId)) return false;

        const exists = (r: Review) => (r.gameId === clean.gameId) && sameUser(r.username, clean.username);
        const table = this._reviews();
        const next = table.some(exists) ? table.map((r) => (exists(r) ? clean : r)) : [...table, clean];
        return this.save(next);
    }

     /** True if the review is gone afterwards, including when it never existed. False only if saving failed. */
    deleteReview(username: string, gameId: number): boolean {
        const table = this._reviews();
        const next = table.filter((r) => !(sameUser(r.username,username) && (r.gameId == gameId)));
        return next.length == table.length ? true : this.save(next);
    }

    private cleanReview(r: Review): Review {
        return {
        gameId: r.gameId,
        username: r.username.trim(),
        review: r.review.trim(),
        rating: Math.min(5, Math.max(0, Number(r.rating) || 0)),
        gameName: r.gameName.trim()
        };
    }

    private save(next: Review[]): boolean {
        try {
            localStorage.setItem(REVIEWS_KEY, JSON.stringify(next))
        } catch {
            return false;
        }
        this._reviews.set(next);
        return true;
    }

    private load(): Review[] {
        try {
            const raw = JSON.parse(localStorage.getItem(REVIEWS_KEY) ?? '[]');
            return Array.isArray(raw)
                ? raw.filter(
                    (r): r is Review => 
                        typeof r?.gameId === 'number' &&
                        typeof r?.username === 'string' &&
                        typeof r?.review === 'string' &&
                        typeof r?.rating === 'number',
                    )
                : [];
        } catch {
            // :P
            return [];
        }

        return [];
    }

}
