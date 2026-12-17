import { Component, computed, inject, signal } from '@angular/core';
import { UpdatedUserProfile, UserSessionService } from '../../core/services/user-session.service';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { GameReviewContainer } from '../detail/components/game-review-container/game-review-container';
import { RouterLink } from '@angular/router';
import { usernameAvailable } from '../../shared/validators/username-available';
import { AuthService } from '../../core/services/auth.service';
import { passwordsMatch } from '../../shared/validators/password-match';
import { passwordExcludesWhitespace } from '../../shared/validators/password-whitespace';

@Component({
  imports: [RouterLink, ReactiveFormsModule, GameReviewContainer],
  selector: 'app-profile',
  styleUrl: './profile.css',
  templateUrl: './profile.html',
})
export class Profile {
  private readonly sessionService = inject(UserSessionService);
  private readonly fb = inject(FormBuilder);
  private readonly auth = inject(AuthService);
  readonly user = this.sessionService.user;

  readonly fullName = computed(() => {
    const current = this.user();
    return current ? `${current.firstname} ${current.lastname}`.trim() : '';
  });

  readonly collections = computed(() => this.sessionService.getUserCollections());

  readonly isEditing = signal(false);
  readonly isSaving = signal(false);
  readonly errorMessage = signal<string | null>(null);
  protected readonly visiblePasswords = signal<Record<string, boolean>>({});

  protected readonly profileForm = this.fb.nonNullable.group(
    {
      username: [
        '',
        [
          Validators.required,
          usernameAvailable((name) => { 
            const currentName = this.user()?.username ?? '';
            //ensures current username isn't marked as taken
            if (name.trim().toLowerCase() === currentName.trim().toLowerCase()) {
              return false;
            }
            return this.auth.usernameTaken(name);
          }),
        ],
      ],
      firstname: ['', [Validators.required]],
      lastname: ['', []],
      currentPassword: ['', [Validators.required]],
      password: ['', [Validators.minLength(8), passwordExcludesWhitespace()]],
      retypepass: ['', []],
    },
    { validators: passwordsMatch },
  );

  startEditing(): void {
    const current = this.user();
    if (!current) return;

    this.errorMessage.set(null);
    this.profileForm.reset({
      username: current.username,
      firstname: current.firstname,
      lastname: current.lastname,
      currentPassword: '',
      password: '',
      retypepass: '',
    });
    this.isEditing.set(true);
  }

  cancelEditing(): void {
    this.errorMessage.set(null);
    this.profileForm.reset({
      username: this.user()?.username ?? '',
      firstname: this.user()?.firstname ?? '',
      lastname: this.user()?.lastname ?? '',
      currentPassword: '',
      password: '',
      retypepass: '',
    });
    this.isEditing.set(false);
  }

  async saveProfile(): Promise<void> {
    this.errorMessage.set(null);

    if (this.profileForm.invalid) {
      this.profileForm.markAllAsTouched();
      return;
    }

    const current = this.user();
    if (!current) return;

    const { username, firstname, lastname, currentPassword, password } =
      this.profileForm.getRawValue();

    this.isSaving.set(true);

    try {
      const authCheck = await this.auth.login(current.username, currentPassword);
      if (!authCheck.ok) {
        this.errorMessage.set('Current password is incorrect.');
        return;
      }

      const newPassword = password.trim();
      const profile: UpdatedUserProfile = {
        firstname: firstname.trim(),
        lastname: lastname.trim(),
        username: username.trim(),
        oldPassword: currentPassword,
        ...(newPassword ? { newPassword: newPassword } : {}),
      };

      const result = await this.sessionService.updateUserProfile(profile);
      if (!result.ok) {
        this.errorMessage.set(result.error ?? 'Could not update profile.');
        return;
      }

      this.isEditing.set(false);
    } catch {
      this.errorMessage.set('Could not save profile changes.');
    } finally {
      this.isSaving.set(false);
    }
  }

  isPasswordVisible(field: string): boolean {
    return !!this.visiblePasswords()[field];
  }

  togglePassword(field: string): void {
    this.visiblePasswords.update((current) => ({
      ...current,
      [field]: !current[field],
    }));
  }

}
