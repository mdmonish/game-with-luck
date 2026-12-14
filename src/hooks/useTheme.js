import { useEffect } from "react";
import useLocalStorage from "./useLocalStorage";

// Light / dark theme shared by every screen, remembered between visits
export default function useTheme() {
  const [theme, setTheme] = useLocalStorage("lbc.theme", "light");
  useEffect(() => {
    document.documentElement.dataset.theme = theme;
  }, [theme]);
  return [theme, setTheme];
}
