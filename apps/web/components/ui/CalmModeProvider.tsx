"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";

const STORAGE_KEY = "tsukumogami:calm";

interface CalmModeContextValue {
  /** Whether calm mode is active. Always false during SSR / before hydration. */
  calm: boolean;
  /** True once the client has read localStorage. Use to avoid animation flash. */
  mounted: boolean;
  toggle: () => void;
}

const CalmModeContext = createContext<CalmModeContextValue>({
  calm: false,
  mounted: false,
  toggle: () => {},
});

export function CalmModeProvider({ children }: { children: ReactNode }) {
  const [calm, setCalm] = useState(false);
  // `mounted` becomes true after the first client-side effect fires.
  // Components that derive className from `calm` should wait for `mounted`
  // before rendering animation classes, so SSR and client output agree.
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    queueMicrotask(() => {
      const stored = localStorage.getItem(STORAGE_KEY);
      const resolved =
        stored !== null
          ? stored === "true"
          : window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      setCalm(resolved);
      setMounted(true);
    });
  }, []);

  useEffect(() => {
    document.documentElement.setAttribute("data-calm", String(calm));
  }, [calm]);

  const toggle = useCallback(() => {
    setCalm((prev) => {
      const next = !prev;
      localStorage.setItem(STORAGE_KEY, String(next));
      return next;
    });
  }, []);

  return (
    <CalmModeContext.Provider value={{ calm, mounted, toggle }}>
      {children}
    </CalmModeContext.Provider>
  );
}

export function useCalmMode(): CalmModeContextValue {
  return useContext(CalmModeContext);
}
