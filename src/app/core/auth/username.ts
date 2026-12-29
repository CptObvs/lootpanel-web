import { pattern, required, schema } from '@angular/forms/signals';

/** Has to match the rule of the backend. */
const USERNAME = /^[\w.-]{1,64}$/;

export const usernameSchema = schema<string>((path) => {
  required(path);
  pattern(path, USERNAME);
});
