// Runs before the first paint, so nobody with an account sees the landing page flash.
const isInstalledApp =
  matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;

if (localStorage.getItem('token') || isInstalledApp) {
  document.documentElement.hidden = true;
  // Same as src/app/shared/start-page.ts.
  location.replace(localStorage.getItem('start-page') === 'community' ? '/community' : '/bots');
}

/** What each coin brings in the example. */
const COIN_POINTS = 50;
const COUNT_TIME_MS = 500;

/** 'off', 'code' while it waits for the login, 'live' while the loot falls, 'on'. See landing.css. */
const show = (state) => (document.documentElement.dataset.demo = state);

// Without this script the page shows the bot running.
show('off');

document.addEventListener('DOMContentLoaded', () => {
  const power = document.getElementById('power');
  const status = document.getElementById('status');
  const numbers = [...document.querySelectorAll('[data-final]')];
  const coins = [...document.querySelectorAll('.falling-coin')];
  let missing = 0;

  const showNumbers = () => {
    for (const number of numbers) {
      const value = Math.round(number.dataset.final - missing);
      number.textContent = value.toLocaleString(document.documentElement.lang);
    }
  };

  const countUpTo = (nextMissing) => {
    const before = missing;
    const start = performance.now();
    const step = (now) => {
      // Someone has switched the bot off and on again.
      if (document.documentElement.dataset.demo !== 'live') return;
      const progress = Math.min(1, Math.max(0, now - start) / COUNT_TIME_MS);
      missing = before + (nextMissing - before) * progress;
      showNumbers();
      if (progress < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  };

  const go = (state) => {
    show(state);
    power.setAttribute('aria-checked', String(state !== 'off'));
    status.textContent = status.dataset[state];
  };

  const finish = () => {
    missing = 0;
    showNumbers();
    go('on');
  };

  go('off');
  power.disabled = false;
  power.addEventListener('click', () =>
    go(document.documentElement.dataset.demo === 'off' ? 'code' : 'off'),
  );

  document.getElementById('confirm').addEventListener('click', () => {
    // The button is about to disappear.
    power.focus({ preventScroll: true });
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return finish();
    missing = coins.length * COIN_POINTS;
    showNumbers();
    go('live');
  });

  coins.forEach((coin, index) =>
    coin.addEventListener('animationend', () =>
      countUpTo((coins.length - 1 - index) * COIN_POINTS),
    ),
  );
  document.querySelector('.falling-drop').addEventListener('animationend', finish);
});
