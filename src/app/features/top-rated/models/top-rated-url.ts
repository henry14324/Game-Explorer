import {
  DEFAULT_FILTERS,
  PERIOD_OPTIONS,
  PLATFORM_OPTIONS,
  TopRatedFilterState,
  TopRatedPeriod,
  TopRatedScope,
  normalizeFilters,
} from './top-rated-query';

// Anything with a get(name) method works, so Angualar's PramMap fits here without this file having to import Angular
export interface QuerySource {
    get(name: string): string | null;
}

// RAWG genre slugs are lowercase letters, digits and dashes. 
// Anything else in the URL is ignored, so a mangled link falls back to "any genre" instead of sending junk to the API
const SLUG = /^[a-z0-9-]+$/;

// the values the dropdowns offers, so a made up ?period=banana or ?platform=99 is ignored
const PERIODS = PERIOD_OPTIONS.map((o) => o.value);
const PLATFORMS = PLATFORM_OPTIONS.map((o) => o.value).filter(Boolean); // drops the "All platforms" empty string


// "new" starts on the monthly window because a single week often has too few
// rated games to fill a ranking. Everything else starts on the normal default
function defaultPeriod(scope: TopRatedScope): TopRatedPeriod {
    return scope === 'new' ? 'monthly' : DEFAULT_FILTERS.period;
} 


// URL -> filters. Missing or invalid params fall back to the defaults, then
// normalizeFilters fixes combos that make no sense (like "new" with past year).
export function filtersFromQuery(query: QuerySource): TopRatedFilterState {
  const scope: TopRatedScope = query.get('view') === 'new' ? 'new' : 'all';
  const period = PERIODS.find((p) => p === query.get('period')) ?? defaultPeriod(scope);
  const genre = query.get('genre') ?? '';
  const platform = query.get('platform') ?? '';

  return normalizeFilters({
    scope,
    period,
    genre: SLUG.test(genre) ? genre : '',
    platform: PLATFORMS.includes(platform) ? platform : '',
    year: query.get('year') ?? '', 
    month: query.get('month') ?? '',
  });
}


// filters -> URL query params, leaving out everything that is still a default
export function filtersToQuery(f: TopRatedFilterState): Record<string, string> {
  const query: Record<string, string> = {};
  if (f.scope === 'new') query['view'] = 'new';
  if (f.period !== defaultPeriod(f.scope)) query['period'] = f.period;
  if (f.period === 'calendar-year') {
    query['year'] = f.year;
    if (f.month) query['month'] = f.month;
  }
  if (f.genre) query['genre'] = f.genre;
  if (f.platform) query['platform'] = f.platform;
  return query;
}