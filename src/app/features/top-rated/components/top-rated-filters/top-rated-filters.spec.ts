import { ComponentFixture, TestBed } from '@angular/core/testing';
import { TopRatedFilters } from './top-rated-filters';

describe('TopRatedFilters', () => {
  let component: TopRatedFilters;
  let fixture: ComponentFixture<TopRatedFilters>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [TopRatedFilters],
    }).compileComponents();

    fixture = TestBed.createComponent(TopRatedFilters);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
