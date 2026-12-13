import { Component, input } from '@angular/core';
import { RawgDeveloper } from '../../../../core/models/developer.model';
import { Router, RouterLink } from '@angular/router';

@Component({
  imports: [RouterLink],
  selector: 'app-dev-card',
  styleUrl: './dev-card.css',
  templateUrl: './dev-card.html',
})
export class DevCard {
  readonly developer = input.required<RawgDeveloper>();
  //readonly selectDeveloper = output<RawgDeveloper>();

  // onSelect(): void {
  //   this.selectDeveloper.emit(this.developer());
  // }
}
