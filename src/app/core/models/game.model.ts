export interface RawgNamedRef  {
  id: number;
  name: string;
  slug: string;
}

export interface RawgGame {
  id: number;
  name: string;
  slug: string;
  released: string | null;
  rating: number;
  ratings_count: number;
  metacritic: number | null;
  background_image: string | null;
  // By MP
  //This fields below are optional so existing test fixtures that build a RwagGame by hand still works. Rwag sends them on list items
  ratings_count?: number;
  genres?: RawgNamedRef[];
  // Platform families (PC, PlayStation, Xbox, Nintendo), best for short chips.
  parent_platforms?: { platform: RawgNamedRef }[];
  // Specific platforms (PS5, Switch, ...), used only as a fallback.
  platforms?: { platform: RawgNamedRef }[] | null;
}

export interface RawgGamesResponse {
  count: number;
  next: string | null;
  previous: string | null;
  results: RawgGame[];
}

// one entry of GET /genres, used to fill the genre filter dropdown
export interface RawgGenre {
  id: number;
  name: string;
  slug: string;
  games_count?: number;
}

export interface RawgGenresResponse {
  count: number;
  next: string | null;
  previous: string | null;
  results: RawgGenre[];
}

export interface SearchGamesOptions {
  page?: number;
  pageSize?: number;
  searchPrecise?: boolean;
  searchExact?: boolean;
  dates?: string;
  genres?: string;
  platforms?: string;
  developers?: string | number;
  ordering?: string;
  parentPlatforms?: string;
  excludeAdditions?: boolean;
}