import { AbstractControl, ValidationErrors, ValidatorFn } from '@angular/forms';

export function usernameAvailable(isTaken: (username: string) => boolean): ValidatorFn {
  return (control: AbstractControl): ValidationErrors | null => {
    const value = String(control.value ?? '').trim();
    if (!value) return null;
    return isTaken(value) ? { usernameTaken: true } : null;
  };
}