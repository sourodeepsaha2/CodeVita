import { useEffect } from "react";
import { useLocation } from "react-router";

/** Resets window scroll position to the top whenever the active route pathname changes. */
export default function ScrollToTop() {
  const { pathname } = useLocation();

  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: "auto" });
  }, [pathname]);

  return null;
}
