import { AbstractControl, ValidationErrors, ValidatorFn } from '@angular/forms';

export function passwordExcludesWhitespace(): ValidatorFn {
  return (control: AbstractControl): ValidationErrors | null => {
    const value = String(control.value ?? '');

    if (!value) return null;

    return /\s/.test(value) ? { noWhitespace: true } : null;
  };
}