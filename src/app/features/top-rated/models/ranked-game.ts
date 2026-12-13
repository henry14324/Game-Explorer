// One game as the top rated page needs it. The RAWG response gets mapped into this shape
// so the components never have to know what the raw API looks like.
export interface RankedGame {
  id: number;
  title: string;
  imageUrl: string | null;
  released: string; // ISO date like 2024-03-12
  genres: string[];
  platforms: string[];
  rating: number;
  ratingsCount: number;
  metacritic: number | null;
}