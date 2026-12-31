// Runs before the first paint, so a saved theme does not flash. See src/app/shared/theme.ts.
const root = document.documentElement;
root.dataset.theme = localStorage.getItem('theme') ?? 'system';

/** Phones colour their status bar like the header of the app. */
function colourStatusBar() {
  const { theme } = root.dataset;
  for (const meta of document.querySelectorAll('meta[name="theme-color"]')) {
    const { scheme } = meta.dataset;
    if (theme === 'system') meta.media = `(prefers-color-scheme: ${scheme})`;
    else meta.media = theme === scheme ? 'all' : 'not all';
  }
}
colourStatusBar();
new MutationObserver(colourStatusBar).observe(root, { attributeFilter: ['data-theme'] });
