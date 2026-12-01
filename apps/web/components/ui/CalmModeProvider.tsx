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
  calm: boolean;
  toggle: () => void;
}

const CalmModeContext = createContext<CalmModeContextValue>({
  calm: false,
  toggle: () => {},
});

export function CalmModeProvider({ children }: { children: ReactNode }) {
  // Start with false (server-rendered value); hydrate on the client.
  const [calm, setCalm] = useState(false);

  useEffect(() => {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored !== null) {
      setCalm(stored === "true");
    } else {
      setCalm(window.matchMedia("(prefers-reduced-motion: reduce)").matches);
    }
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
    <CalmModeContext.Provider value={{ calm, toggle }}>
      {children}
    </CalmModeContext.Provider>
  );
}

export function useCalmMode(): CalmModeContextValue {
  return useContext(CalmModeContext);
}
