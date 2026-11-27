import { useEffect } from "react";

const DEFAULT_TITLE = "AlgoLog – Practice, reflect, retry";

/** Sets the browser tab title, e.g. "Login | AlgoLog". */
export function useDocumentTitle(title) {
  useEffect(() => {
    document.title = title ? `${title} | AlgoLog` : DEFAULT_TITLE;
  }, [title]);
}
