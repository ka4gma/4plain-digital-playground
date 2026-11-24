// GERADO por scripts/sync-tokens.mjs a partir de figma/tokens.figma.json. Não editar à mão.
export const motionTokens = {
  "duration": {
    "micro": 200,
    "base": 600,
    "scene": 1200,
    "transition": 700
  },
  "stagger": 60,
  "spring": {
    "lens": {
      "mass": 1,
      "stiffness": 180,
      "damping": 24
    },
    "lensOpen": {
      "mass": 1,
      "stiffness": 150,
      "damping": 21
    },
    "lensClose": {
      "mass": 1,
      "stiffness": 260,
      "damping": 34
    },
    "letter": {
      "mass": 1,
      "stiffness": 120,
      "damping": 14
    },
    "magnet": {
      "mass": 1,
      "stiffness": 300,
      "damping": 28
    }
  },
  "squashMax": 0.06,
  "holdMin": 300,
  "ease": {
    "out": "cubic-bezier(0.22, 1, 0.36, 1)",
    "inOut": "cubic-bezier(0.87, 0, 0.13, 1)"
  }
} as const;

export const layoutTokens = {
  "margin-d": 64,
  "margin-m": 20,
  "gutter-d": 24,
  "gutter-m": 12,
  "section-gap-d": 160,
  "section-gap-m": 96,
  "lens-rest-d": 170,
  "lens-hover-d": 210,
  "lens-open-d": 1800,
  "lens-rest-m": 168,
  "lens-open-m": 1100,
  "lens-touch-offset": 144,
  "lens-ring-w": 2,
  "touch-min": 44,
  "cursor-dot-size": 10,
  "cursor-ring-size": 56
} as const;
