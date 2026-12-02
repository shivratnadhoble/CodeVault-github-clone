import { createContext, useContext } from "react";

export const THEMES = [
  { id: "obsidian", label: "Midnight Indigo" },
  { id: "aurora", label: "Emerald Slate" },
  { id: "sunset", label: "Warm Amber" },
  { id: "daylight", label: "Crisp Light" },
];

export const ThemeContext = createContext(null);

export const useTheme = () => {
  return useContext(ThemeContext);
};
