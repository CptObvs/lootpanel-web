// Runs before the first paint, so a saved theme does not flash. See src/app/shared/theme.ts.
document.documentElement.dataset.theme = localStorage.getItem('theme') ?? 'system';
