// Listed on the About page and handled by KeyboardShortcuts.
export const SHORTCUTS = [
  { keys: "Space", action: "Play or pause" },
  { keys: "Shift + →", action: "Next song" },
  { keys: "Shift + ←", action: "Previous song" },
  { keys: "→ / ←", action: "Skip forward or back 5 seconds" },
  { keys: "↑ / ↓", action: "Volume up or down" },
  { keys: "/", action: "Search" },
] as const;
