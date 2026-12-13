// this is just a class for the top-rated page, for now it just registers the child components so their tags show up in the HTML, this is a work in progress 
import { Component, computed, signal } from '@angular/core';
import { GameRankCard } from '../../components/game-rank-card/game-rank-card';
import { GotyBanner } from '../../components/goty-banner/goty-banner';
import { RankingsPagination } from '../../components/rankings-pagination/rankings-pagination';
import { TopRatedFilters } from '../../components/top-rated-filters/top-rated-filters';
import { RankedGame } from '../../models/ranked-game';

const PAGE_SIZE = 10;
const TOTAL_GAMES = 100; 
@Component({
  imports: [TopRatedFilters, GotyBanner, GameRankCard, RankingsPagination],
  selector: 'app-top-rated-page',
  styleUrl: './top-rated-page.css',
  templateUrl: './top-rated-page.html',
})
export class TopRatedPage {
  // this is just mock data for now for testing the new page code and that it refects it corrertly, once we get the shared rawg-api I gonna update it.
  private readonly allGames = signal<RankedGame[]>(this.buildMockGames(TOTAL_GAMES));

  protected readonly currentPage = signal(1);

  protected readonly totalPages = computed(() => Math.ceil(this.allGames().length / PAGE_SIZE));

  // Rank of the first game on this page, so page 2 starts at 11 and not back at 1.
  protected readonly startRank = computed(() => (this.currentPage() - 1) * PAGE_SIZE + 1);

  protected readonly visibleGames = computed(() => {
    const start = (this.currentPage() - 1) * PAGE_SIZE;
    return this.allGames().slice(start, start + PAGE_SIZE);
  });

  protected onPageChange(page: number): void {
    this.currentPage.set(page);

    // now the list is long, so we send the user back to the top when they change pages.
    window.scroll({ top: 0, behavior: 'smooth'});
  }

  private buildMockGames(total: number): RankedGame[] {
    const genres = ['Action', 'Adventure', 'RPG', 'Strategy', 'Puzzle'];
    const platforms = ['PC', 'PlayStation', 'Xbox', 'Nintendo Switch'];

    return Array.from({ length: total}, (_, i) => ({
      id: i + 1, 
      title: `Test Game Title ${i + 1}`, 
      imageUrl: null, 
      released: '2024-03-12', 
      genres: [genres[i % genres.length], genres[(i + 1) % genres.length]],
      platforms: platforms.slice(0, 2 + (i % 3)),
      rating: 4.9 - i * 0.01,
      ratingsCount: 12034 - i * 37,
      metacritic: 95 - (i % 20),
    }));
  }
}
