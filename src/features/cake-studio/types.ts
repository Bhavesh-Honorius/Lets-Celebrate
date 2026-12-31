export type CakeShape = "round" | "square" | "heart";
export type CakeFlavor = "vanilla" | "chocolate" | "strawberry" | "red velvet";
export type FrostingStyle = "smooth" | "textured" | "drip";
export type CakeTheme = "warm" | "lavender" | "celebration";
export type CakeDecoration = "berries" | "sprinkles" | "flowers";

export type CakeConfig = {
  shape: CakeShape;
  flavor: CakeFlavor;
  layers: 1 | 2 | 3;
  frostingColor: string;
  frostingStyle: FrostingStyle;
  candles: number;
  decorations: CakeDecoration[];
  recipientName: string;
  message: string;
  theme: CakeTheme;
};

export const defaultCakeConfig: CakeConfig = {
  shape: "round",
  flavor: "vanilla",
  layers: 2,
  frostingColor: "#e6a2b2",
  frostingStyle: "drip",
  candles: 3,
  decorations: ["berries", "sprinkles"],
  recipientName: "Someone lovely",
  message: "make a wish",
  theme: "warm",
};

export const flavorColors: Record<CakeFlavor, string> = {
  vanilla: "#d6a56f",
  chocolate: "#60413b",
  strawberry: "#c97c78",
  "red velvet": "#9d424b",
};
