import { createContext, useContext } from "react";

export const THEMES = [
  { id: "azure", label: "Crisp Azure (White & Blue)" },
  { id: "frost", label: "Sky Frost" },
  { id: "cobalt", label: "Cobalt Minimal" },
  { id: "navy", label: "Midnight Navy (Dark)" },
];

export const ThemeContext = createContext(null);

export const useTheme = () => {
  return useContext(ThemeContext);
};
