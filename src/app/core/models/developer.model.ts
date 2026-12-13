export interface RawgDeveloper {
  id: number;
  name: string;
  slug: string;
  games_count: number;
  image_background: string | null;
}

export interface RawgDevelopersResponse {
  count: number;
  next: string | null;
  previous: string | null;
  results: RawgDeveloper[];
}

export interface SearchDevelopersOptions {
  page?: number;
  pageSize?: number;
}

export interface RawgDeveloperDetail extends RawgDeveloper {
  description?: string;
  description_raw?: string;
}