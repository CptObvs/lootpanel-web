import { map, type Observable, takeWhile } from 'rxjs';
import { api } from '../../api/client';
import { DEFAULT_EVENT, eventStream$, type ServerEvent } from '../../api/event-stream';

const isEnd = ({ name }: ServerEvent) => name === 'end';

/**
 * Lines in batches as they arrive, first an empty batch once connected. Fails if the
 * connection breaks and completes when the console ends, i.e. the miner stopped.
 */
export function consoleStream$(id: string, tail: number): Observable<string[]> {
  return eventStream$((signal) =>
    api.GET('/instances/{id}/logs', {
      params: { path: { id }, query: { tail } },
      parseAs: 'stream',
      signal,
    }),
  ).pipe(
    takeWhile((events) => !events.some(isEnd), true),
    map((events) => events.filter(({ name }) => name === DEFAULT_EVENT).map(({ data }) => data)),
  );
}
