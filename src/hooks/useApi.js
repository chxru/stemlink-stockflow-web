import { useEffect, useState } from "react";

import { getErrorMessage } from "@/api/client";

/**
 * Load data from the API when the component mounts, and again whenever a
 * value in `deps` changes. Returns { data, setData, loading, error, reload }.
 */
export function useApi(fetcher, deps = [], initialData = null) {
  const [data, setData] = useState(initialData);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reloadCount, setReloadCount] = useState(0);

  useEffect(() => {
    // ignore a response that arrives after the component moved on
    let ignore = false;
    setLoading(true);

    fetcher()
      .then((result) => {
        if (ignore) return;
        setData(result);
        setError("");
      })
      .catch((requestError) => {
        if (!ignore) setError(getErrorMessage(requestError));
      })
      .finally(() => {
        if (!ignore) setLoading(false);
      });

    return () => {
      ignore = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, reloadCount]);

  return {
    data,
    setData,
    loading,
    error,
    reload: () => setReloadCount((count) => count + 1),
  };
}
