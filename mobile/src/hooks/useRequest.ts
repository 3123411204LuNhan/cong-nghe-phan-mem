import { useCallback, useEffect, useState } from "react";
import { errorMessage } from "@/services/client";

export const useRequest = <T,>(request: () => Promise<T>) => {
  const [revision, setRevision] = useState(0);
  const [result, setResult] = useState<{ request: typeof request; revision: number; data?: T; error: string }>();

  useEffect(() => {
    let active = true;
    request().then((data) => { if (active) setResult({ request, revision, data, error: "" }); })
      .catch((failure: unknown) => {
        if (active) setResult({ request, revision, error: errorMessage(failure) });
      });
    return () => { active = false; };
  }, [request, revision]);

  const reload = useCallback(() => setRevision((number) => number + 1), []);
  const current = result?.request === request ? result : undefined;
  const loading = current?.revision !== revision;
  return { data: current?.data, error: loading ? "" : current.error, loading, reload };
};
