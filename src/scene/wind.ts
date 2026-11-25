/** Seconds of wind so far. Every shader shares this one number, so nothing has to be updated piece by piece. */
export const wind = { value: 0 };

/** 0 is dry ground, 1 is mud and puddles. */
export const wetness = { value: 0 };

/** 0 is bare ground, 1 is a village under snow. */
export const snow = { value: 0 };

/** Shifts a point by its `sway`. Gusts come and go, and roll over the board from west to east. */
export const SWAY = /* glsl */ `
  float gust = 0.55 + 0.45 * sin(wind * 0.7 - position.x * 0.16) * sin(wind * 0.31 + position.z * 0.1);
  transformed.x += sway * gust * (0.6 + 0.4 * sin(wind * 2.1 + position.x + position.z * 0.7));
  transformed.z += sway * gust * 0.45 * sin(wind * 1.7 + position.z * 1.3);
`;
