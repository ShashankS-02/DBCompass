import { createContext, useContext } from "react";

export type Theme = "dark" | "light";

export interface ThemeState {
  theme: Theme;
  toggleTheme: () => void;
  setTheme: (theme: Theme) => void;
}

export const ThemeContext = createContext<ThemeState | null>(null);

export function useTheme(): ThemeState {
  const state = useContext(ThemeContext);
  if (state === null) {
    throw new Error("useTheme must be used inside ThemeProvider");
  }
  return state;
}

/** Chart colours that follow the theme (Recharts needs literal values, not classes). */
export function useChartColors() {
  const { theme } = useTheme();
  return theme === "dark"
    ? {
        grid: "#2B2D58",
        axis: "#A2A4C8",
        primary: "#8B6DFF",
        secondary: "#22D3EE",
        tertiary: "#F472B6",
        tooltipBg: "#14152E",
        tooltipText: "#EEEFFA",
      }
    : {
        grid: "#E0E0F0",
        axis: "#53547A",
        primary: "#7C5CFF",
        secondary: "#06B6D4",
        tertiary: "#EC4899",
        tooltipBg: "#FFFFFF",
        tooltipText: "#17182D",
      };
}
