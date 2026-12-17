import { RawgGame } from '../../../core/models/game.model';
// One game as the top rated page needs it. The RAWG response gets mapped into this shape
// so the components never have to know what the raw API looks like.
export interface RankedGame {
  id: number;
  title: string;
  imageUrl: string | null;
  released: string | null; // ISO date like 2024-03-12, RAWG leaves it null for unreleased games
  genres: string[];
  platforms: string[];
  rating: number;
  ratingsCount: number;
  metacritic: number | null;
  description: string | null; 
}

// the single place where RAWG's field names (name, background_image, ratings_count, ...) are
// translated into what the components use, if the api shape changes, this the only fun to touch
export function toRankedGame(g: RawgGame, description: string | null = null): RankedGame {
  // Prefer platform families so the chips stay short (PC, PlayStation, Xbox,
  // Nintendo). Fall back to specific platforms if the families are missing.
  const platformRefs = g.parent_platforms?.length ? g.parent_platforms : (g.platforms ?? []);

  return {
    id: g.id, 
    title: g.name, 
    imageUrl: g.background_image, 
    released: g.released, 
    genres: (g.genres ?? []).map((genre) => genre.name),
    platforms: platformRefs.map((p) => p.platform.name),
    rating: g.rating,
    ratingsCount: g.ratings_count ?? 0,
    metacritic: g.metacritic,
    description,
  }
}