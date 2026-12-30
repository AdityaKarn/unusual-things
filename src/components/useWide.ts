"use client";
import { useEffect } from "react";

/** Small-screen panels are modal. If the window grows past them they must close, or the page stays locked behind them. */
export function useCloseWhenWide(close: () => void) {
  useEffect(() => {
    const wide = window.matchMedia("(min-width: 48rem)");
    const onChange = () => { if (wide.matches) close(); };
    wide.addEventListener("change", onChange);
    return () => wide.removeEventListener("change", onChange);
  }, [close]);
}
