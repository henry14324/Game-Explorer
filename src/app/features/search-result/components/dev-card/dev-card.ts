import { Component, input } from '@angular/core';
import { RawgDeveloper } from '../../../../core/models/developer.model';

@Component({
  imports: [],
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
