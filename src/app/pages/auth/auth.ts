import { NgModule, Component,inject,signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';

type Mode = 'login' | 'register';

@Component({
  imports: [ReactiveFormsModule],
  selector: 'app-auth',
  styleUrl: './auth.css',
  templateUrl: './auth.html',
  
})
export class Auth {
  private fb = inject(FormBuilder);

  protected mode = signal<Mode>('login');
  protected visiblePasswords = signal<Record<string, boolean>>({});

  protected loginForm = this.fb.nonNullable.group({
    username: ['', [Validators.required]],
    password: ['', [Validators.required]]
  });

  protected registerForm = this.fb.nonNullable.group({
    username: ['', [Validators.required]],
    firstname: ['', [Validators.required]],
    lastname: ['',[]],
    password: ['', [Validators.required, Validators.minLength(8)]],
    retypepass: ['', [Validators.required, Validators.minLength(8)]] //matches first passwords
  });

  setMode(mode : Mode) {
    this.mode.set(mode);
  }

   isPasswordVisible(id: string): boolean {
    return !!this.visiblePasswords()[id];
  }

  togglePassword(id: string) {
    this.visiblePasswords.update(current => ({ ...current, [id]: !current[id] }));
  }

  submitLogin() {
    if (this.loginForm.invalid) {
      this.loginForm.markAllAsTouched();
      return;
    }
    console.log('Login submitted for ', this.loginForm.getRawValue().username)
  }

  submitRegister() {
    if (this.registerForm.invalid) {
      this.registerForm.markAllAsTouched();
      return;
    }
    console.log('Register submitted for ', this.registerForm.getRawValue().username)
  }


}
