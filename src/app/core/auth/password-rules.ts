import { computed } from '@angular/core';
import { schema, validate } from '@angular/forms/signals';
import { t } from '../../shared/i18n/i18n';

const MIN_LENGTH = 8;
const MAX_LENGTH = 72;

export const passwordRule = computed(() => t().settings.passwordRule(MIN_LENGTH, MAX_LENGTH));

/** Not with maxLength(), because that lets the browser cut off a longer password unnoticed. */
export const newPasswordSchema = schema<string>((path) =>
  validate(path, ({ value }) => {
    const { length } = value();
    return length >= MIN_LENGTH && length <= MAX_LENGTH ? null : { kind: 'length' };
  }),
);
