import { useRef, useState } from "react";
import { errorMessage } from "@/services/client";

export const useAction = () => {
  const lock = useRef(false);
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const run = async (key: string, action: () => Promise<void>, success?: string) => {
    if (lock.current) return;
    lock.current = true;
    setBusy(key);
    setError("");
    setNotice("");
    try { await action(); if (success) setNotice(success); }
    catch (failure) { setError(errorMessage(failure)); }
    finally { lock.current = false; setBusy(""); }
  };

  return { busy, error, notice, run, setError };
};
