import { ValidationErrors, ValidatorFn } from '@angular/forms';

export const passwordsMatch: ValidatorFn = (group): ValidationErrors | null => {
  const password = group.get('password')?.value;
  const retype = group.get('retypepass')?.value;

  if (!password && !retype) return null;

  return password !== retype ? { passwordMismatch: true } : null;
};