import { Service } from '@angular/core';


export interface Review {
    game_id: number; //id of reviewed game.
    username: string; //username of user that reviewed game. with game_id, composite key
    review: string;
    rating: number; //stars out of five
}


@Service()
export class ReviewService {
    getReviewsByUsername(username: string): Review[] | null {
        return null;
    }

    getReviewsByGame(game_id: number): Review[] | null{
        return null;
    }

    getReview(username: string, game_id: number): Review | null {
        return null;
    }

    updateReview(review: Review): boolean { //can prolly be used for both creating a review and updating a review. existing reviews are replaced.
        return true;
    }
    
    saveReview(review: Review): boolean {
        return true;
    }

    deleteReview(username: string, gameId: number): boolean {
        return true;
    }

    private cleanReview(r: Review): Review {
        return {
        game_id: r.game_id,
        username: r.username,
        review: r.review.trim(),
        rating: Math.min(5, Math.max(0, Number(r.rating) || 0)),
        };
    }

}
