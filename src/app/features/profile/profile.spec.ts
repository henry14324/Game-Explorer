import { ComponentFixture, TestBed } from '@angular/core/testing';
import { signal } from '@angular/core';
import { provideRouter } from '@angular/router';
import { AuthResult, AuthService } from '../../core/services/auth.service';
import { Review, ReviewService } from '../../core/services/review.service';
import {
  GameCollection,
  UpdatedUserProfile,
  UserSession,
  UserSessionService,
} from '../../core/services/user-session.service';
import { Profile } from './profile';

describe('Profile', () => {
  let component: Profile;
  let fixture: ComponentFixture<Profile>;
  const profile: UserSession = {
    username: 'morgan',
    firstname: 'Morgan',
    lastname: 'Lee',
  };
  const collections: GameCollection[] = [
    { name: 'Favorites', game_ids: [7, 8] },
    { name: 'Played', game_ids: [7] },
  ];
  const review: Review = {
    gameId: 7,
    gameName: 'The Legend of Zelda',
    username: 'morgan',
    review: 'A timeless adventure.',
    rating: 4,
  };
  const session = {
    user: signal<UserSession | null>(profile),
    isLoggedIn: signal(true),
    getUserCollections: vi.fn(() => collections),
    updateUserProfile: vi.fn(
      async (_updated: UpdatedUserProfile): Promise<AuthResult> => ({ ok: true }),
    ),
  };
  const auth = {
    usernameTaken: vi.fn(() => false),
    login: vi.fn(async (_username: string, _password: string): Promise<AuthResult> => ({
      ok: true,
    })),
  };
  const reviewService = {
    getReviewsByUsername: vi.fn(() => [review]),
  };

  function setInputValue(selector: string, value: string): void {
    const input = (fixture.nativeElement as HTMLElement).querySelector(
      selector,
    ) as HTMLInputElement;
    input.value = value;
    input.dispatchEvent(new Event('input'));
  }

  beforeEach(async () => {
    session.user.set(profile);
    session.isLoggedIn.set(true);
    session.getUserCollections.mockClear();
    session.updateUserProfile.mockClear();
    auth.usernameTaken.mockClear();
    auth.login.mockReset();
    auth.login.mockImplementation(async () => ({ ok: true }));
    reviewService.getReviewsByUsername.mockClear();

    await TestBed.configureTestingModule({
      imports: [Profile],
      providers: [
        provideRouter([]),
        { provide: UserSessionService, useValue: session },
        { provide: AuthService, useValue: auth },
        { provide: ReviewService, useValue: reviewService },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(Profile);
    component = fixture.componentInstance;
    fixture.detectChanges();
    await fixture.whenStable();
  });

  it('renders the user profile, collections, and profile reviews', () => {
    const element = fixture.nativeElement as HTMLElement;
    const text = element.textContent ?? '';

    expect(text).toContain('Morgan Lee');
    expect(text).toContain('@morgan');
    expect(text).toContain('Favorites');
    expect(text).toContain('A timeless adventure.');
    expect(reviewService.getReviewsByUsername).toHaveBeenCalledWith('morgan');
    expect(element.querySelector('a[href="/library?collection=Favorites"]')).not.toBeNull();
  });

  it('populates the edit form and restores saved values when editing is cancelled', () => {
    (fixture.nativeElement as HTMLElement).querySelector('button')?.click();
    fixture.detectChanges();

    expect(component.isEditing()).toBe(true);
    expect(
      (fixture.nativeElement.querySelector('#profile-username') as HTMLInputElement).value,
    ).toBe('morgan');

    setInputValue('#profile-firstname', 'Unsaved');
    component.cancelEditing();
    fixture.detectChanges();

    expect(component.isEditing()).toBe(false);
    expect(
      (fixture.nativeElement.querySelector('#profile-firstname') as HTMLInputElement | null),
    ).toBeNull();
    (fixture.nativeElement as HTMLElement).querySelector('button')?.click();
    fixture.detectChanges();
    expect(
      (fixture.nativeElement.querySelector('#profile-firstname') as HTMLInputElement).value,
    ).toBe('Morgan');
  });

  it('verifies the current password and saves valid profile changes', async () => {
    component.startEditing();
    fixture.detectChanges();
    setInputValue('#profile-username', 'morgan-new');
    setInputValue('#profile-firstname', 'Morgan Updated');
    setInputValue('#profile-current-password', 'current-secret');
    fixture.detectChanges();

    await component.saveProfile();

    expect(auth.login).toHaveBeenCalledWith('morgan', 'current-secret');
    expect(session.updateUserProfile).toHaveBeenCalledWith({
      username: 'morgan-new',
      firstname: 'Morgan Updated',
      lastname: 'Lee',
      oldPassword: 'current-secret',
    });
    expect(component.isEditing()).toBe(false);
    expect(component.isSaving()).toBe(false);
  });

  it('shows an error and does not save when the current password is incorrect', async () => {
    auth.login.mockImplementationOnce(async () => ({
      ok: false,
      error: 'invalid credentials',
    }));
    component.startEditing();
    fixture.detectChanges();
    setInputValue('#profile-current-password', 'wrong-password');
    fixture.detectChanges();

    await component.saveProfile();
    fixture.detectChanges();

    expect(component.errorMessage()).toBe('Current password is incorrect.');
    expect(session.updateUserProfile).not.toHaveBeenCalled();
    expect((fixture.nativeElement as HTMLElement).querySelector('[role="alert"]')?.textContent)
      .toContain('Current password is incorrect.');
  });

  it('toggles visibility for the selected password field', () => {
    component.startEditing();
    fixture.detectChanges();

    const passwordInput = fixture.nativeElement.querySelector(
      '#profile-current-password',
    ) as HTMLInputElement;
    expect(passwordInput.type).toBe('password');

    component.togglePassword('currentPassword');
    fixture.detectChanges();

    expect(passwordInput.type).toBe('text');
  });
});
