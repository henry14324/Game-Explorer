import { Component, computed, effect, inject, signal } from '@angular/core';
import { UpdatedUserProfile, UserSessionService } from '../../core/services/user-session.service';
import { AuthService } from '../../core/services/auth.service';
import { FormsModule } from '@angular/forms';
import { GameReviewContainer } from '../detail/components/game-review-container/game-review-container';

@Component({
  imports: [FormsModule, GameReviewContainer],
  selector: 'app-profile',
  styleUrl: './profile.css',
  templateUrl: './profile.html',
})
export class UserProfile {
  private readonly sessionService = inject(UserSessionService);
  private readonly authService = inject(AuthService);

  readonly user = this.sessionService.user;

  readonly fullName = computed(() => {
    const current = this.user();
    return current ? `${current.firstname} ${current.lastname}`.trim() : '';
  });

  readonly collections = computed(() => this.sessionService.getUserCollections());

  readonly isEditing = signal(false);
  readonly isSaving = signal(false);
  readonly errorMessage = signal<string | null>(null);

  readonly firstnameDraft = signal('');
  readonly lastnameDraft = signal('');
  readonly usernameDraft = signal('');
  readonly passwordDraft = signal('');
  readonly confirmPasswordDraft = signal('');

  constructor() {
    effect(() => {
      const current = this.user();
      if (current && !this.isEditing()) {
        this.resetDrafts();
      }
    });
  }

  startEditing(): void {
    this.errorMessage.set(null);
    this.resetDrafts();
    this.isEditing.set(true);
  }

  cancelEditing(): void {
    this.errorMessage.set(null);
    this.resetDrafts();
    this.isEditing.set(false);
  }

  async saveProfile(event: Event): Promise<void> {
    event.preventDefault();
    this.errorMessage.set(null);

    const current = this.user();
    if (!current) return;

    const firstname = this.firstnameDraft().trim();
    const lastname = this.lastnameDraft().trim();
    const username = this.usernameDraft().trim();
    const password = this.passwordDraft().trim();
    const confirmPassword = this.confirmPasswordDraft();

    if (!firstname || !lastname || !username) {
      this.errorMessage.set('First name, last name, and username are required.');
      return;
    }

    if (password && password !== confirmPassword) {
      this.errorMessage.set('Passwords do not match.');
      return;
    }

    this.isSaving.set(true);

    try {
      let profile: UpdatedUserProfile = {
        firstname,
        lastname,
        username,
        ...(password ? { password } : {}),
      }
      const result = await this.sessionService.updateUserProfile(profile);

      if (!result) {
        this.errorMessage.set('Could not update profile.');
        return;
      }
      else
        console.log("it works!!");

      this.passwordDraft.set('');
      this.confirmPasswordDraft.set('');
      this.isEditing.set(false);
    } catch {
      this.errorMessage.set('Could not save profile changes.');
    } finally {
      this.isSaving.set(false);
    }
  }

  private resetDrafts(): void {
    const current = this.user();
    this.firstnameDraft.set(current?.firstname ?? '');
    this.lastnameDraft.set(current?.lastname ?? '');
    this.usernameDraft.set(current?.username ?? '');
    this.passwordDraft.set('');
    this.confirmPasswordDraft.set('');
  }
}
