import { useCallback, useEffect, useState } from 'react';
export default function useResource(loader) {
  const [attempt, setAttempt] = useState(0);
  const [state, setState] = useState({ loading: true });
  useEffect(() => {
    const controller = new AbortController();
    setState({ loading: true });
    loader(controller.signal)
      .then((result) => { if (!controller.signal.aborted) setState({ ...result, loading: false }); })
      .catch((error) => { if (!controller.signal.aborted) setState({ error, loading: false }); });
    return () => controller.abort();
  }, [loader, attempt]);
  const retry = useCallback(() => setAttempt((value) => value + 1), []);
  return { ...state, retry };
}
