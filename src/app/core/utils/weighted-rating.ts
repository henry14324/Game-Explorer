import { RawgGame } from '../models/game.model';

// RAWG allows at most 40 results per request
export const POOL_PAGE_SIZE = 40;

// how many games rankByWeightedRating keeps when no limit is given
export const DEFAULT_RANK_LIMIT = 100;

export interface RankOptions {
  // games with fewer player ratings than this are dropped. The default of 1 means "at least one rating"
  minRatings?: number;
  // how many games to keep, default 100
  limit?: number;
  // true (default) sorts by the weighted score. false keeps the order RAWG gave us
  // (for a text search that is relevance) and only filters out the unrated games.
  sort?: boolean;
  // true adds the unrated games that have a cover image after the rated ones, so a short
  // window with few rated games does not end up almost empty. Default false.
  backfill?: boolean;
  // how many 40 game pages searchGamesRanked fetches before ranking, 1 to 3, default 3.
  // It is read by the service, not by rankByWeightedRating itself.
  poolPages?: number;
}

/**
 * Ranks a pool of games by a weighted rating (a Bayesian average, the same
 * idea IMDb uses for its Top 250):
 *
 *   score = (votes * rating + m * overallAverage) / (votes + m)
 *
 * - overallAverage: the mean rating of the pool, so a game with few votes is
 *   pulled toward "average" instead of keeping a lucky 5.0.
 * - m: how many votes a game needs before its own rating counts more than the
 *   overall average. We use the pool's median vote count, so it adapts: a pool
 *   of famous games asks for many votes, a pool of last week's releases (where
 *   everything has few votes) asks for few. The floor of 5 stops a tiny pool
 *   from trusting 1 or 2 votes.
 *
 * Games with no ratings are dropped, they cannot be "top rated" (unless backfill is on).
 * here is the link for more reading on the formula: https://globalcalcs.com/en/math/bayesian-weighted-rating/?r=8.5&v=50000&c=7&m=25000 
 */
// without this I was getting very weird result for the top rated game, so I am using my custom formula from IMDb
export function rankByWeightedRating(pool: RawgGame[], options: RankOptions = {}): RawgGame[] {
  const { minRatings = 1, limit = DEFAULT_RANK_LIMIT, sort = true, backfill = false } = options;

  const rated = pool.filter((g) => (g.ratings_count ?? 0) >= minRatings && g.rating > 0);

  let ranked: RawgGame[] = rated;
  if (sort && rated.length > 0) {
    const counts = rated.map((g) => g.ratings_count ?? 0).sort((a, b) => a - b);
    const median = counts[Math.floor(counts.length / 2)];
    const m = Math.max(5, median);
    const overallAverage = rated.reduce((sum, g) => sum + g.rating, 0) / rated.length;

    ranked = rated
      .map((game) => {
        const votes = game.ratings_count ?? 0;
        return { game, score: (votes * game.rating + m * overallAverage) / (votes + m) };
      })
      .sort((a, b) => b.score - a.score)
      .map((entry) => entry.game);
  }

  if (backfill && ranked.length < limit) {
    const taken = new Set(ranked);
    const unrated = pool.filter((g) => !taken.has(g) && g.background_image);
    ranked = [...ranked, ...unrated];
  }

  return ranked.slice(0, limit);
}