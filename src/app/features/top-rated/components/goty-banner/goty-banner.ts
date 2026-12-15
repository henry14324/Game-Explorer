import { Component, input } from '@angular/core';
import { RankedGame } from '../../models/ranked-game';
import { DecimalPipe } from '@angular/common';
import { RouterLink } from '@angular/router';

@Component({
  imports: [RouterLink, DecimalPipe],
  selector: 'app-goty-banner',
  styleUrl: './goty-banner.css',
  templateUrl: './goty-banner.html',
})
export class GotyBanner {
  // the page passes the rank 1 game from the "Past year" view
  readonly game = input.required<RankedGame>();
}
