import { useEffect, useState } from "react";
import { request } from "@/lib/client";

/** Loads a list and refreshes it every five seconds while the page is visible. */
export function useRecords<T>(url: string, prepare?: () => Promise<void>) {
  const [records, setRecords] = useState<T[]>([]);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState("");
  useEffect(() => {
    let active = true;
    let loading = false;
    async function load() {
      if (loading) return;
      loading = true;
      try {
        await prepare?.();
        const data = await request<T[]>(url);
        if (active) {
          setRecords(data);
          setReady(true);
          setError("");
        }
      } catch (error) {
        if (active)
          setError(
            error instanceof Error ? error.message : "Unable to load records",
          );
      } finally {
        loading = false;
      }
    }
    void load();
    const timer = setInterval(() => {
      if (!document.hidden) void load();
    }, 5000);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, [url, prepare]);
  return { records, setRecords, ready, error };
}
