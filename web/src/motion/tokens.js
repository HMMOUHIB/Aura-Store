// Motion tokens — three tempos, used everywhere (CSS mirrors these in tokens.css).
export const dur = {
  micro: 0.18,     // hovers, presses, toggles
  std: 0.32,       // panels, drawers, filters
  cine: 0.72,      // hero reveals, image wipes, page entrances
};

export const ease = {
  out: [0.16, 1, 0.3, 1],        // decelerate: things arriving
  inOut: [0.65, 0, 0.35, 1],     // symmetrical: things moving across
  snap: [0.2, 0.9, 0.1, 1],
};

export const spring = {
  soft: { type: 'spring', stiffness: 260, damping: 30, mass: 0.9 },
  snappy: { type: 'spring', stiffness: 520, damping: 34 },
};
