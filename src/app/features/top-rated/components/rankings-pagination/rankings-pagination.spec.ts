import { ComponentFixture, TestBed } from '@angular/core/testing';
import { RankingsPagination } from './rankings-pagination';

describe('RankingsPagination', () => {
  let component: RankingsPagination;
  let fixture: ComponentFixture<RankingsPagination>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [RankingsPagination],
    }).compileComponents();

    fixture = TestBed.createComponent(RankingsPagination);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
