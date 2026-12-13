import { RawgGame } from "./game.model";

export interface RawgNamedEntity {
  id: number;
  name: string;
  slug: string;
}

export interface RawgPlatformEntry {
  platform: RawgNamedEntity;
  released_at: string | null;
  requirements?: {
    minimum?: string;
    recommended?: string;
  };
}

export interface RawgGameDetail extends RawgGame {
  description_raw: string;
  description: string;
  website: string;
  playtime: number;
  background_image_additional: string | null;
  genres: RawgNamedEntity[];
  platforms: RawgPlatformEntry[];
  developers: RawgNamedEntity[];
  publishers: RawgNamedEntity[];
}