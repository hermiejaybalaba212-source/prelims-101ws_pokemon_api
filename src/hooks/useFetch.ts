import { useEffect, useState } from 'react';

export type AsyncState<T> =
  | { status: 'loading'; data: null; error: null }
  | { status: 'success'; data: T; error: null }
  | { status: 'error'; data: null; error: string };

export function useFetch<T>(url: string): AsyncState<T> {
  const [state, setState] = useState<AsyncState<T>>({
    status: 'loading',
    data: null,
    error: null,
  });

  useEffect(() => {
    const controller = new AbortController();

    setState({ status: 'loading', data: null, error: null });

    const load = async (): Promise<void> => {
      try {
        const response = await fetch(url, { signal: controller.signal });
        if (!response.ok) {
          throw new Error(`Request failed with status ${response.status}.`);
        }
        const data = (await response.json()) as T;
        setState({ status: 'success', data, error: null });
      } catch (error: unknown) {
        if (error instanceof DOMException && error.name === 'AbortError') return;
        setState({
          status: 'error',
          data: null,
          error: error instanceof Error ? error.message : 'Unable to load data.',
        });
      }
    };

    void load();
    return () => controller.abort();
  }, [url]);

  return state;
}
