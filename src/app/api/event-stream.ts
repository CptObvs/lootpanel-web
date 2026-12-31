import { type MonoTypeOperatorFunction, Observable, race, retry, timer } from 'rxjs';
import { reconnected } from './connection';
import { errorMessage } from './request';

export interface ServerEvent {
  name: string;
  data: string;
}

interface StreamResult {
  data?: ReadableStream<Uint8Array<ArrayBuffer>> | null;
  error?: unknown;
  response: Response;
}

/** Name of events sent without one */
export const DEFAULT_EVENT = 'message';

const BLANK_LINE = /\r?\n\r?\n/;
const FIRST_RETRY_DELAY_MS = 1_000;
const MAX_RETRY_DELAY_MS = 30_000;
/** The server sends something at least every 15 seconds. */
export const IDLE_TIMEOUT_MS = 45_000;

/** Returns null for comments, which only keep the connection alive. */
function parseEvent(block: string): ServerEvent | null {
  let name = '';
  const data: string[] = [];
  for (const line of block.split(/\r?\n/)) {
    const [, field, value] = /^(\w+)(?:: ?(.*))?$/s.exec(line) ?? [];
    if (field === 'event') name = value ?? '';
    if (field === 'data') data.push(value ?? '');
  }
  if (!name && data.length === 0) return null;
  return { name: name || DEFAULT_EVENT, data: data.join('\n') };
}

/**
 * Read server-sent events in batches as they arrive. The first batch is empty and means
 * "connected". The stream has no regular end: it fails when the connection breaks or stays silent, e.g. because
 * the network has changed.
 * EventSource cannot send the Authorization header, hence fetch.
 */
export function eventStream$(
  connect: (signal: AbortSignal) => Promise<StreamResult>,
): Observable<ServerEvent[]> {
  return new Observable((subscriber) => {
    const abort = new AbortController();
    let watchdog: ReturnType<typeof setTimeout>;
    const expectData = () => {
      clearTimeout(watchdog);
      watchdog = setTimeout(() => subscriber.error(new Error('Connection lost')), IDLE_TIMEOUT_MS);
    };

    const read = async () => {
      expectData();
      const { data: body, error, response } = await connect(abort.signal);
      if (!response.ok || !body) throw new Error(errorMessage(error, response));
      subscriber.next([]);

      const reader = body.pipeThrough(new TextDecoderStream()).getReader();
      let buffer = '';
      while (true) {
        const { done, value } = await reader.read();
        if (done) throw new Error('Connection lost');
        expectData();
        const blocks = (buffer + value).split(BLANK_LINE);
        buffer = blocks.pop()!;
        const events = blocks.map(parseEvent).filter((event) => event !== null);
        if (events.length) subscriber.next(events);
      }
    };

    read().catch((error) => subscriber.error(error));
    return () => {
      clearTimeout(watchdog);
      abort.abort();
    };
  });
}

/** Connect again after a failure and wait longer with every failure in a row. */
export function retryWithBackoff<T>(): MonoTypeOperatorFunction<T> {
  return retry({
    delay: (_error, attempt) =>
      race(
        timer(Math.min(FIRST_RETRY_DELAY_MS * 2 ** (attempt - 1), MAX_RETRY_DELAY_MS)),
        reconnected,
      ),
    resetOnSuccess: true,
  });
}
