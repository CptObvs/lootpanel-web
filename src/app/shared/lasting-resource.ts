import {
  resource,
  type ResourceLoader,
  type ResourceRef,
  signal,
  type Signal,
  untracked,
} from '@angular/core';

export interface LastingResource<T> {
  /** Undefined until the first load succeeded. */
  readonly value: Signal<T | undefined>;
  /** Why the latest load failed, otherwise empty. */
  readonly error: Signal<string>;
  readonly isLoading: Signal<boolean>;
  /** For an answer that already contains the new state. */
  set(value: T): void;
  reload(): void;
}

/** A resource that keeps its value when loading it again fails. */
export function lastingResource<T, R>(options: {
  params?: () => R;
  loader: ResourceLoader<T, R>;
}): LastingResource<T> {
  const error = signal('');
  const source: ResourceRef<T | undefined> = resource<T | undefined, R>({
    params: options.params,
    loader: async (request) => {
      let failure = '';
      try {
        return await options.loader(request);
      } catch (e) {
        failure = (e as Error).message;
        return source.value();
      } finally {
        if (!request.abortSignal.aborted) error.set(failure);
      }
    },
  });
  return {
    value: source.value.asReadonly(),
    error: error.asReadonly(),
    isLoading: source.isLoading,
    set: (value) => source.set(value),
    reload: () =>
      untracked(() => {
        // Drop a running load: its answer may be outdated, and reload() would do nothing.
        if (source.isLoading()) source.set(source.value());
        source.reload();
      }),
  };
}
