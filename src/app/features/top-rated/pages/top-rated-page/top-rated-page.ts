// this is just a class for the top-rated page, for now it just registers the child components so their tags show up in the HTML, this is a work in progress 
import { Component } from '@angular/core';
import { GameRankCard } from '../../components/game-rank-card/game-rank-card';
import { GotyBanner } from '../../components/goty-banner/goty-banner';
import { RankingsPagination } from '../../components/rankings-pagination/rankings-pagination';
import { TopRatedFilters } from '../../components/top-rated-filters/top-rated-filters';

@Component({
  imports: [TopRatedFilters, GotyBanner, GameRankCard, RankingsPagination],
  selector: 'app-top-rated-page',
  styleUrl: './top-rated-page.css',
  templateUrl: './top-rated-page.html',
})
export class TopRatedPage {}
