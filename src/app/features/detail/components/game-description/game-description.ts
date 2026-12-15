import { Component, computed, input } from '@angular/core';
import { RawgGameDetail } from '../../../../core/models/game-detail.model';
import { RouterLink } from '@angular/router';

@Component({
  imports: [RouterLink],
  selector: 'app-game-description',
  styleUrl: './game-description.css',
  templateUrl: './game-description.html',
})
export class GameDescription {
  readonly game = input.required<RawgGameDetail>();

  readonly genreNames = computed(() =>
    (this.game().genres ?? []).map((genre) => genre.name).join(', '),
  );

  readonly platformNames = computed(() =>
    (this.game().platforms ?? []).map((entry) => entry.platform.name).join(', '),
  );

  // readonly developerNames = computed(() =>
  //   (this.game().developers ?? []).map((dev) => dev.name).join(', '),
  // );
  readonly developers = computed(() => this.game().developers ?? []);

  readonly publisherNames = computed(() =>
    (this.game().publishers ?? []).map((pub) => pub.name).join(', '),
  );
}
