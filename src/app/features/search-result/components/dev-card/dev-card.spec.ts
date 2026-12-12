import { ComponentFixture, TestBed } from '@angular/core/testing';
import { DevCard } from './dev-card';

describe('DevCard', () => {
  let component: DevCard;
  let fixture: ComponentFixture<DevCard>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [DevCard],
    }).compileComponents();

    fixture = TestBed.createComponent(DevCard);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
