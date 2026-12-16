import { ComponentFixture, TestBed } from '@angular/core/testing';
import { RawgDeveloperDetail } from '../../../../core/models/developer.model';
import { DevDescription } from './dev-description';

describe('DevDescription', () => {
  let component: DevDescription;
  let fixture: ComponentFixture<DevDescription>;
  const developer: RawgDeveloperDetail = {
    id: 42,
    name: 'Nintendo',
    slug: 'nintendo',
    games_count: 12,
    image_background: null,
    description_raw: ' <p>A <strong>creative</strong> studio.</p> ',
  };

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [DevDescription],
    }).compileComponents();

    fixture = TestBed.createComponent(DevDescription);
    component = fixture.componentInstance;
    fixture.componentRef.setInput('developer', developer);
    fixture.detectChanges();
    await fixture.whenStable();
  });

  it('renders developer details and strips markup from the description', () => {
    const text = (fixture.nativeElement as HTMLElement).textContent ?? '';

    expect(component.descriptionText()).toBe('A creative studio.');
    expect(text).toContain('Nintendo');
    expect(text).toContain('12');
    expect(text).toContain('A creative studio.');
    expect(text).not.toContain('<strong>');
  });
});
