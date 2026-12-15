export interface RawgGame {
  id: number;
  name: string;
  slug: string;
  released: string | null;
  rating: number;
  ratings_count: number;
  metacritic: number | null;
  background_image: string | null;
}

export interface RawgGamesResponse {
  count: number;
  next: string | null;
  previous: string | null;
  results: RawgGame[];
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
}