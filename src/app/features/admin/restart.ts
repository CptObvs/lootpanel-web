const HEALTH_URL = '/api/health';
const POLL_MS = 2_000;
/** The panel answers for a moment before it stops. */
const SHUTDOWN_MS = 5_000;

const wait = (milliseconds: number) => new Promise((resolve) => setTimeout(resolve, milliseconds));

const isHealthy = () =>
  fetch(HEALTH_URL).then(
    ({ ok }) => ok,
    () => false,
  );

/** Opens the app again as soon as the restarted panel answers. */
export async function reloadAfterRestart(): Promise<void> {
  await wait(SHUTDOWN_MS);
  while (!(await isHealthy())) await wait(POLL_MS);
  window.location.reload();
}
