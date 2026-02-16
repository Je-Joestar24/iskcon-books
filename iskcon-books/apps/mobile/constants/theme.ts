import { MD3LightTheme } from "react-native-paper";

export const theme = {
  ...MD3LightTheme,
  colors: {
    ...MD3LightTheme.colors,
    primary: "#C62828",
    primaryContainer: "#FFCDD2",
    secondary: "#F9A825",
    secondaryContainer: "#FFF9C4",
    surface: "#FFFFFF",
    background: "#FAFAFA",
    error: "#B00020",
    onPrimary: "#FFFFFF",
    onSecondary: "#000000",
    outline: "#79747E",
  },
};

export const colors = theme.colors;
