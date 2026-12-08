import { useCallback, useEffect, useState } from "react";
import { errorMessage } from "@/services/client";

export const useRequest = <T,>(request: () => Promise<T>) => {
  const [data, setData] = useState<T>();
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [revision, setRevision] = useState(0);

  useEffect(() => {
    let active = true;
    setError("");
    setLoading(true);
    request().then((result) => { if (active) setData(result); })
      .catch((failure: unknown) => { if (active) setError(errorMessage(failure)); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [request, revision]);

  const reload = useCallback(() => setRevision((number) => number + 1), []);
  return { data, error, loading, reload };
};
