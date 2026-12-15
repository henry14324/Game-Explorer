import { Component, input, model} from '@angular/core';
import { GameFilterValues } from '../../core/models/filter.model';

export interface FilterOption {
  label: string;
  value: string;
}

@Component({
  imports: [],
  selector: 'app-game-filter',
  styleUrl: './game-filter.css',
  templateUrl: './game-filter.html',
})
export class GameFilters {
  readonly filters = model.required<GameFilterValues>();
  readonly vertical = input(false);

  readonly years: readonly string[] = Array.from({ length: 35 }, (_, idx) =>
    String(2026 - idx),
  );

  readonly genres: readonly FilterOption[] = [
    { label: 'Action', value: 'action' },
    { label: 'Indie', value: 'indie' },
    { label: 'Adventure', value: 'adventure' },
    { label: 'RPG', value: 'role-playing-games-rpg' },
    { label: 'Strategy', value: 'strategy' },
    { label: 'Shooter', value: 'shooter' },
    { label: 'Puzzle', value: 'puzzle' },
    { label: 'Platformer', value: 'platformer' },
  ];

  readonly platforms: readonly FilterOption[] = [
    { label: 'PC', value: '4' },
    { label: 'PlayStation 5', value: '187' },
    { label: 'PlayStation 4', value: '18' },
    { label: 'Xbox Series X/S', value: '186' },
    { label: 'Xbox One', value: '1' },
    { label: 'Nintendo Switch', value: '7' },
    { label: 'iOS', value: '3' },
    { label: 'Android', value: '21' },
  ];

  updateField(field: keyof GameFilterValues, value: string): void {
    this.filters.update((current) => ({
      ...current,
      [field]: value,
    }));
  }

  resetFilters(): void {
    this.filters.set({
      releaseYear: '',
      genre: '',
      platformId: '',
    });
  }
}
