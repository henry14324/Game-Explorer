import { ComponentFixture, TestBed } from '@angular/core/testing';
import { GotyBanner } from './goty-banner';

describe('GotyBanner', () => {
  let component: GotyBanner;
  let fixture: ComponentFixture<GotyBanner>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [GotyBanner],
    }).compileComponents();

    fixture = TestBed.createComponent(GotyBanner);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
