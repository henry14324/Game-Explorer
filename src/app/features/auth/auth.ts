import { NgModule, Component,inject,signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Route, ActivatedRoute, Router} from '@angular/router';
import { passwordsMatch } from '../../shared/validators/password-match';
import { usernameAvailable } from '../../shared/validators/username-available';
import { AuthService } from '../../core/services/auth.service';
import { UserSessionService } from '../../core/services/user-session.service';
import { passwordExcludesWhitespace } from '../../shared/validators/password-whitespace';

type Mode = 'login' | 'register';

@Component({
  imports: [ReactiveFormsModule],
  selector: 'app-auth',
  styleUrl: './auth.css',
  templateUrl: './auth.html',
  
})
export class Auth {
  private readonly fb = inject(FormBuilder);
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly session = inject(UserSessionService);
  private readonly route = inject(ActivatedRoute);

  protected mode = signal<Mode>('login');
  protected visiblePasswords = signal<Record<string, boolean>>({});
  protected formError = signal<string | null>(null);
  protected submitting = signal(false);

  protected loginForm = this.fb.nonNullable.group({
    username: ['', [Validators.required]],
    password: ['', [Validators.required]]
  });

  protected registerForm = this.fb.nonNullable.group(
    {
    username: ['', [Validators.required, usernameAvailable(name => this.auth.usernameTaken(name))]],
    firstname: ['', [Validators.required]],
    lastname: ['',[]],
    password: ['', [Validators.required, Validators.minLength(8), passwordExcludesWhitespace()]],
    retypepass: ['', [Validators.required]]
    },
    {validators: passwordsMatch}
  );

  private readonly registerMessages: Record<string, Record<string, string>> = {
    username: { 
      required: 'Username is required.',
      usernameTaken: 'That username is already taken.',
    },
    firstname: { required: 'First name is required.' },
    password: {
      required: 'Password is required.',
      minlength: 'Password must be at least 8 characters.',
      noWhitespace: 'Password cannot include whitespace characters.'
    },
    retypepass: { required: 'Please confirm your password.' },
  };

  protected errorFor(name: string): string | null {
    const control = this.registerForm.get(name);
    if (!control?.touched) return null;

    if (control.errors) {
      const key = Object.keys(control.errors)[0];
      return this.registerMessages[name]?.[key] ?? 'This value is not valid.';
    }

    if (name === 'retypepass' && this.registerForm.hasError('passwordMismatch')) {
      return 'Passwords do not match.';
    }
    return null;
  }

  setMode(mode : Mode) {
    this.formError.set(null);
    this.mode.set(mode);
  }

  isPasswordVisible(id: string): boolean {
    return !!this.visiblePasswords()[id];
  }

  togglePassword(id: string) {
    this.visiblePasswords.update(current => ({ ...current, [id]: !current[id] }));
  }

  private goAfterAuth() {
    const url = this.route.snapshot.queryParamMap.get('returnUrl');
    const safe = url && url.startsWith('/') && !url.startsWith('//') ? url : '/home'
    console.log(safe);
    return this.router.navigateByUrl('safe', {replaceUrl: true});
  }

  async submitLogin() {
    if (this.loginForm.invalid || this.submitting()) return;
    this.formError.set(null);
    this.submitting.set(true);
    try {
      const {username, password} = this.loginForm.getRawValue();
      const result = await this.session.login(username, password);
      if (!result.ok) {
        this.formError.set(result.error ?? 'Login failed.');
        return;
      }
      console.log('Login submitted for ', this.loginForm.getRawValue().username)
      await this.goAfterAuth();
    } finally {
      this.submitting.set(false);
    }

    
  }

  async submitRegister() {
    if (this.registerForm.invalid || this.submitting()) return;
    this.formError.set(null);
    this.submitting.set(true);

    try {
      const {username, firstname, lastname, password} = this.registerForm.getRawValue();
      const result = await this.session.register({username, firstname, lastname, password});
      if (!result.ok) {
        this.formError.set(result.error ?? 'Registration failed.');
        return;
      }
      console.log('Register submitted for ', this.registerForm.getRawValue().username)
      await this.goAfterAuth();
    } finally {
      this.submitting.set(false);
    }
    
  }

}
