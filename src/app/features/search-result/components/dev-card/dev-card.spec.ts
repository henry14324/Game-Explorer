import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { RawgDeveloper } from '../../../../core/models/developer.model';
import { DevCard } from './dev-card';

describe('DevCard', () => {
  let component: DevCard;
  let fixture: ComponentFixture<DevCard>;
  const developer: RawgDeveloper = {
    id: 42,
    name: 'Nintendo',
    slug: 'nintendo',
    games_count: 12,
    image_background: null,
  };

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [DevCard],
      providers: [provideRouter([])],
    }).compileComponents();

    fixture = TestBed.createComponent(DevCard);
    component = fixture.componentInstance;
    fixture.componentRef.setInput('developer', developer);
    fixture.detectChanges();
    await fixture.whenStable();
  });

  it('shows developer details and links to the developer page', () => {
    expect(component).toBeTruthy();
    const element = fixture.nativeElement as HTMLElement;

    expect(element.textContent).toContain('Nintendo');
    expect(element.textContent).toContain('Games: 12');
    expect(element.textContent).toContain('No Preview Image');
    expect(element.querySelector('a')?.getAttribute('href')).toBe('/developer/42');
  });
});
