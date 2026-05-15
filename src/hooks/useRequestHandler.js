import { useCallback, useEffect, useRef, useState } from "react";

export default function useRequestHandler({
  initialLoading = false,
  initialLabel = "Loading..."
} = {}) {
  const mountedRef = useRef(true);
  const requestRef = useRef(0);
  const [status, setStatus] = useState({
    loading: initialLoading,
    refreshing: false,
    label: initialLabel,
    error: null
  });

  useEffect(() => {
    return () => {
      mountedRef.current = false;
      requestRef.current += 1;
    };
  }, []);

  const updateStatus = useCallback((next) => {
    if (!mountedRef.current) return;
    setStatus((prev) => ({ ...prev, ...next }));
  }, []);

  const run = useCallback(
    async ({
      request,
      onSuccess,
      onError,
      label = initialLabel,
      refreshing = false
    }) => {
      const requestId = requestRef.current + 1;
      requestRef.current = requestId;

      updateStatus({
        loading: !refreshing,
        refreshing,
        label,
        error: null
      });

      try {
        const data = await request();
        if (!mountedRef.current || requestId !== requestRef.current) {
          return { stale: true };
        }

        if (onSuccess) {
          await onSuccess(data);
        }

        updateStatus({
          loading: false,
          refreshing: false,
          label: "",
          error: null
        });
        return { data, stale: false };
      } catch (error) {
        if (!mountedRef.current || requestId !== requestRef.current) {
          return { error, stale: true };
        }

        if (onError) {
          await onError(error);
        }

        updateStatus({
          loading: false,
          refreshing: false,
          label: "",
          error
        });
        return { error, stale: false };
      }
    },
    [initialLabel, updateStatus]
  );

  return {
    ...status,
    isBusy: status.loading || status.refreshing,
    run
  };
}
