import { TestBed } from '@angular/core/testing';
import { GameLookupService } from './game-lookup.service';

describe('GameLookupService', () => {
  let service: GameLookupService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(GameLookupService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
