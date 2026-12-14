import { useEffect, useState } from "react";

// useState that remembers its value in the browser between visits.
// Falls back to normal state if storage isn't available (private mode etc).
export default function useLocalStorage(key, initialValue) {
  const [value, setValue] = useState(() => {
    try {
      const saved = window.localStorage.getItem(key);
      return saved !== null ? JSON.parse(saved) : initialValue;
    } catch {
      return initialValue;
    }
  });

  useEffect(() => {
    try {
      window.localStorage.setItem(key, JSON.stringify(value));
    } catch {
      /* storage full or blocked — the game still works, it just won't remember */
    }
  }, [key, value]);

  return [value, setValue];
}
