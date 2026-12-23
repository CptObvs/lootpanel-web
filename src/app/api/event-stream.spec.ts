import { eventStream$, IDLE_TIMEOUT_MS, type ServerEvent } from './event-stream';

function collect(
  chunks: string[],
  status = 200,
): Promise<{ events: ServerEvent[]; error: string }> {
  const data = new ReadableStream<Uint8Array<ArrayBuffer>>({
    start(controller) {
      for (const chunk of chunks) controller.enqueue(new TextEncoder().encode(chunk));
      controller.close();
    },
  });
  return new Promise((resolve) => {
    const events: ServerEvent[] = [];
    eventStream$(async () => ({ data, response: new Response(null, { status }) })).subscribe({
      next: (batch) => events.push(...batch),
      error: (error: Error) => resolve({ events, error: error.message }),
    });
  });
}

describe('eventStream$', () => {
  it('joins events split across chunks and skips comments', async () => {
    const { events } = await collect([
      'data: fir',
      'st\n',
      '\n: keepalive\n\nevent: x\ndata: {}\n\n',
    ]);
    expect(events).toEqual([
      { name: 'message', data: 'first' },
      { name: 'x', data: '{}' },
    ]);
  });

  it('keeps indentation, blank lines and characters split across chunks', async () => {
    const { events } = await collect(['data:   at x\r\n\r', '\ndata: \n\ndata:a\ndata: b\n\n']);
    expect(events.map(({ data }) => data)).toEqual(['  at x', '', 'a\nb']);
  });

  it('fails when the connection closes', async () => {
    expect((await collect(['data: first\n\n'])).error).toBe('Connection lost');
  });

  it('fails on error responses', async () => {
    expect((await collect([], 502)).error).toBe('Something went wrong (502)');
  });

  it('fails when the server falls silent', async () => {
    vi.useFakeTimers();
    try {
      let send!: (text: string) => void;
      let signal!: AbortSignal;
      const data = new ReadableStream<Uint8Array<ArrayBuffer>>({
        start: (controller) => {
          send = (text) => controller.enqueue(new TextEncoder().encode(text));
        },
      });
      let error = '';
      eventStream$(async (given) => {
        signal = given;
        return { data, response: new Response() };
      }).subscribe({ error: ({ message }: Error) => (error = message) });

      await vi.advanceTimersByTimeAsync(IDLE_TIMEOUT_MS - 1);
      send(': keepalive\n\n');
      await vi.advanceTimersByTimeAsync(IDLE_TIMEOUT_MS - 1);
      expect(error).toBe('');
      await vi.advanceTimersByTimeAsync(1);
      expect(error).toBe('Connection lost');
      expect(signal.aborted).toBe(true);
    } finally {
      vi.useRealTimers();
    }
  });
});
