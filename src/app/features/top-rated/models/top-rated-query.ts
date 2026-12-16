import { SearchGamesOptions } from '../../../core/models/game.model';

/**
 * Just a quick note on the api and it's key API limination 
 * 
 * RAWG cannot rank games by how they were rated inside a time window.
 * It can only:
 * a. filter games by RELEASE date via `dates=start,end`
 * b. sort the result by `rating`. So "past week / month / year" here means
 *    "best rated games RELEASED in that window", not "games whose ratings rose
 *    during that window". Anything else would need our own backend or a stored
 *    history of ratings, which this client-only project does not have.
 * 
 * Bc of that, "New releases only" and the past week / past month periods
 * return the same data. I kept both because my stories ask for both, and
 * "New releases only" simply limits the choices to windows that make sense.
 */

// 'yearly' is the rolling past 365 days, 'calendar-year' is a year the user picks (2019, and optionally a month)
export type TopRatedPeriod = 'weekly' | 'monthly' | 'yearly' | 'all-time' | 'calendar-year';
export type TopRatedScope = 'all' | 'new';



// this is named "filterState" so it does not clash with the TopRatedFilters componet
export interface TopRatedFilterState {
    scope: TopRatedScope;
    period: TopRatedPeriod;
    // RAWG genre slug, empty string means any genre
    genre: string;
    // RAWG parent platform id (PC, PlayStation, Xbox, Nintendo), empty means any
    platform: string;
    // Only used when period is 'calendar-year'. year is like "2019", month is "1" to "12",
    // and an empty month means the whole year. Both are empty for every other period.
    year: string;
    month: string;
}

// 10 games per page
export const PAGE_SIZE = 10;

//Only the top 100 are ever shown (10 pages). "All time" would otherwise report tens of thousands of pages, 
// and ranks that deep stop meaning anything bc RAWG sorts by average rating. which gets noisy with few votes
export const MAX_RANKED = 100;

// // RAWG allows at most 40 results per request
// export const POOL_PAGE_SIZE = 40;

// // 3 requests of 40 = a pool of 120 candidates to re-rank
// export const POOL_PAGES = 3;

export const DEFAULT_FILTERS: TopRatedFilterState = {
  scope: 'all',
  period: 'all-time',
  genre: '',
  platform: '',
  year: '',
  month: '',
};

export const PERIOD_OPTIONS: { value: TopRatedPeriod; label: string }[] = [
  { value: 'weekly', label: 'Past week' },
  { value: 'monthly', label: 'Past month' },
  { value: 'yearly', label: 'Past year' },
  { value: 'calendar-year', label: 'Specific year' },
  { value: 'all-time', label: 'All time' },
];


// "new" data only goes back a month at most, never a full year
export const NEW_PERIODS: readonly TopRatedPeriod[] = ['weekly', 'monthly'];

// The period dropdown shrinks when "new releases only" is checked
export function periodOptionsFor(scope: TopRatedScope): { value: TopRatedPeriod; label: string }[] {
    return scope === 'new' ? PERIOD_OPTIONS.filter((o) => NEW_PERIODS.includes(o.value)) : PERIOD_OPTIONS;
}

// The oldest year in the year dropdown, before this RAWG has very few games with any ratings
const FIRST_YEAR = 1990;

const YEAR_FORMAT = /^\d{4}$/;
const MONTH_FORMAT = /^([1-9]|1[0-2])$/;

// Newest year first, so the dropdown opens on the most recent years
export function yearOptions(): string[] {
  const last = new Date().getFullYear();
  return Array.from({ length: last - FIRST_YEAR + 1 }, (_, i) => String(last - i));
}

const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

// "Whole year" plus the 12 months. In the current year the months that have not
// happened yet are disabled, because nothing can be released in them.
export function monthOptionsFor(year: string): { value: string; label: string; disabled: boolean }[] {
  const now = new Date();
  const isThisYear = Number(year) === now.getFullYear();
  return [
    { value: '', label: 'Whole year', disabled: false },
    ...MONTH_NAMES.map((label, i) => ({
      value: String(i + 1),
      label,
      disabled: isThisYear && i > now.getMonth(),
    })),
  ];
}


// Genres are not listed here, cause the page loads them from RawgApiService.getGenres()
// (GET /genres), so the dropdown always matches RAWG and the slugs are valid


/**
 * I am using RAWG's `parent_platforms` param instead of `platforms` because of my story 7
 * which asks for families (PC, Xbox, PlayStation, Nintendo), and a parent platform
 * already groups every console generation (PS2 and PS4 both sit under
 * PlayStation). That means one id per option instead of a hand-maintained list
 * of console ids that goes stale.
 */

export const PLATFORM_OPTIONS: { value: string; label: string }[] = [
  { value: '', label: 'All platforms' },
  { value: '1', label: 'PC' },
  { value: '2', label: 'PlayStation' },
  { value: '3', label: 'Xbox' },
  { value: '7', label: 'Nintendo' },
];

// Local date parts are on purpose since toISOString() converts to UTC, which in the
// evening in the US would give "tomorrow" and shift every window by a day.
function toIsoDate(d: Date): string {
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${month}-${day}`;
}

function daysAgo(days: number, from: Date): Date {
    const d = new Date(from);
    d.setDate(d.getDate() - days);
    return d;
}

// RAWG wants the format `dates=YYYY-MM-DD,YYYY-MM-DD`and undefined means no date filter
function dateRange(f: TopRatedFilterState): string | undefined {
    // the window always ends today, which also keeps unreleased game out
    const today = new Date();
    switch (f.period) {
        case 'weekly':
            return `${toIsoDate(daysAgo(7, today))},${toIsoDate(today)}`;
        case 'monthly':
            return `${toIsoDate(daysAgo(30, today))},${toIsoDate(today)}`
        case 'yearly':
            return `${toIsoDate(daysAgo(365, today))},${toIsoDate(today)}`;
        case 'calendar-year': {
            // normalizeFilters guarantees a valid year (and a valid month or none) by this point
            // new Date(year, month, 0) is the last day of the month before "month", a handy way to get a month end.
            const year = Number(f.year);
            const start = f.month ? new Date(year, Number(f.month) - 1, 1) : new Date(year, 0, 1);
            const end = f.month ? new Date(year, Number(f.month), 0) : new Date(year, 11, 31);
            // same rule as the other windows, never ask for dates in the future
            return `${toIsoDate(start)},${toIsoDate(end > today ? today : end)}`;
        }
        case 'all-time':
            return undefined;
    }
}

// this keeps the filters valid when one control changes another one's options
export function normalizeFilters(f: TopRatedFilterState): TopRatedFilterState {
  let next = f;

  if (next.scope === 'new' && !NEW_PERIODS.includes(next.period)) {
    next = { ...next, period: 'weekly' }; // past year / all time / a picked year make no sense for "new"
  }

  // year and month only mean something for a picked year, so every other period clears them
  if (next.period !== 'calendar-year') {
    return next.year || next.month ? { ...next, year: '', month: '' } : next;
  }

  const now = new Date();
  const yearOk =
    YEAR_FORMAT.test(next.year) && Number(next.year) >= FIRST_YEAR && Number(next.year) <= now.getFullYear();
  // a missing or invalid year falls back to the last COMPLETE year, since the current one is still filling up
  const year = yearOk ? next.year : String(now.getFullYear() - 1);

  const monthOk =
    MONTH_FORMAT.test(next.month) &&
    !(Number(year) === now.getFullYear() && Number(next.month) > now.getMonth() + 1);

  return { ...next, year, month: monthOk ? next.month : '' };
}


/**
 * Turns UI filters into the options our shared service already understands.
 * Optional keys are only added when set, so we never send empty params.
 */
export function toSearchOptions(f: TopRatedFilterState): SearchGamesOptions {
    const dates = dateRange(f);

    return {
        // `added` = how many players put the game in their library. It is a good
        // popularity signal, so the pool is full of games many people know and
        // rate, instead of obscure games with 4 votes. We re-rank it ourselves.
        ordering: '-added',
        // this will always be on, without it, DLC and special editions can take ranking spots
        // and duplicate the base game in a "top rated" list
        excludeAdditions: true, 
        ...(dates ? { dates } : {}), 
        ...(f.genre ? { genres: f.genre } : {}), 
        ...(f.platform ? { parentPlatforms: f.platform } : {}),
    };
}

// /**
//  * Ranks a pool of games by a weighted rating (a Bayesian average, the same
//  * idea IMDb uses for its Top 250):
//  *
//  *   score = (votes * rating + m * overallAverage) / (votes + m)
//  *
//  * - overallAverage: the mean rating of the pool, so a game with few votes is
//  *   pulled toward "average" instead of keeping a lucky 5.0.
//  * - m: how many votes a game needs before its own rating counts more than the
//  *   overall average. We use the pool's median vote count, so it adapts: a pool
//  *   of famous games asks for many votes, a pool of last week's releases (where
//  *   everything has few votes) asks for few. The floor of 5 stops a tiny pool
//  *   from trusting 1 or 2 votes.
//  *
//  * Games with no ratings are dropped, they cannot be "top rated".
//  * here is the link for more reading on the formula: https://globalcalcs.com/en/math/bayesian-weighted-rating/?r=8.5&v=50000&c=7&m=25000 
//  */
// // without this I was getting very weird result for the top rated game, so I am using my custom formula from IMDb
// export function rankByWeightedRating(pool: RawgGame[]): RawgGame[] {
//   const rated = pool.filter((g) => (g.ratings_count ?? 0) > 0 && g.rating > 0);
//   if (rated.length === 0) return [];

//   const counts = rated.map((g) => g.ratings_count ?? 0).sort((a, b) => a - b);
//   const median = counts[Math.floor(counts.length / 2)];
//   const m = Math.max(5, median);
//   const overallAverage = rated.reduce((sum, g) => sum + g.rating, 0) / rated.length;

//   return rated
//     .map((game) => {
//       const votes = game.ratings_count ?? 0;
//       return { game, score: (votes * game.rating + m * overallAverage) / (votes + m) };
//     })
//     .sort((a, b) => b.score - a.score)
//     .slice(0, MAX_RANKED)
//     .map((entry) => entry.game);
// }


// Always shown in the filter bar, because the order is not just "highest number first". 
export const RANKING_NOTE =
  'Games are ranked by a weighted score that also counts how many players rated them, so a 5.0 from a handful of ratings does not beat a 4.6 from thousands.';

// The note about the release date limitation, shown inside the filter bar
export function periodNote(f: TopRatedFilterState): string | null {
  switch (f.period) {
    case 'weekly':
    case 'monthly':
    case 'yearly':
    case 'calendar-year':
      return 'These periods filter by release date. You are seeing the best rated games released in that window, not games whose ratings rose during it. Short windows have few games, so ratings there are based on fewer votes.';
    case 'all-time':
      return null;
  }
}