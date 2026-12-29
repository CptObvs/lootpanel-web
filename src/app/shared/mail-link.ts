const MAIL = /^[^\s@?&]+@[^\s@?&]+\.[^\s@?&]+$/;

/** Opens the mail program if the text is an address, otherwise null. */
export const mailLink = (text: string): string | null =>
  MAIL.test(text)
    ? `mailto:${text.split('@').map(encodeURIComponent).join('@')}?subject=LootPanel`
    : null;
