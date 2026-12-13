import { Component, computed, input } from '@angular/core';
import { RawgDeveloperDetail } from '../../../../core/models/developer.model';

@Component({
  imports: [],
  selector: 'app-dev-description',
  styleUrl: './dev-description.css',
  templateUrl: './dev-description.html',
})
export class DevDescription {
  readonly developer = input.required<RawgDeveloperDetail>();

  readonly descriptionText = computed(() => {
    const dev = this.developer();
    const raw = (dev.description_raw ?? dev.description ?? '').trim();
    return raw.replace(/<[^>]*>/g, '').trim();
  });
}
