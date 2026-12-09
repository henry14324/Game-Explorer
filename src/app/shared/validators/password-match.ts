import { ValidationErrors, ValidatorFn } from '@angular/forms';

export const passwordsMatch: ValidatorFn = (group): ValidationErrors | null => {
  const password = group.get('password')?.value;
  const retype = group.get('retypepass')?.value;
  return retype && password !== retype ? { passwordMismatch: true } : null;
};