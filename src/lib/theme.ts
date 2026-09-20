export const DEFAULT_THEME_COLOR = "#0891b2";

const HEX_COLOR = /^#[0-9a-f]{6}$/i;

type HslColor = { h: number; s: number; l: number };

const hexToHsl = (hex: string): HslColor | null => {
  if (!HEX_COLOR.test(hex)) return null;

  const value = hex.slice(1);
  const r = parseInt(value.slice(0, 2), 16) / 255;
  const g = parseInt(value.slice(2, 4), 16) / 255;
  const b = parseInt(value.slice(4, 6), 16) / 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const delta = max - min;
  let h = 0;

  if (delta) {
    if (max === r) h = ((g - b) / delta) % 6;
    else if (max === g) h = (b - r) / delta + 2;
    else h = (r - g) / delta + 4;
    h = Math.round(h * 60);
    if (h < 0) h += 360;
  }

  const l = (max + min) / 2;
  const s = delta ? delta / (1 - Math.abs(2 * l - 1)) : 0;
  return { h, s: Math.round(s * 100), l: Math.round(l * 100) };
};

const hslValue = ({ h, s, l }: HslColor) => `${h} ${s}% ${l}%`;

export const isThemeColor = (color: string) => HEX_COLOR.test(color);

export const applyThemeColor = (color: string) => {
  const base = hexToHsl(color);
  if (!base) return;

  const root = document.documentElement;
  const dark = { ...base, l: Math.max(22, base.l - 9) };
  const glow = { ...base, s: Math.min(100, base.s + 4), l: Math.min(64, base.l + 17) };
  const light = { ...base, s: Math.min(100, Math.max(45, base.s)), l: 96 };
  const border = { ...base, s: Math.min(42, Math.max(20, base.s)), l: 88 };
  const foreground = base.l > 62 ? "220 39% 11%" : "0 0% 100%";

  root.style.setProperty("--primary", hslValue(base));
  root.style.setProperty("--primary-foreground", foreground);
  root.style.setProperty("--primary-light", hslValue(light));
  root.style.setProperty("--primary-dark", hslValue(dark));
  root.style.setProperty("--primary-glow", hslValue(glow));
  root.style.setProperty("--accent", hslValue(light));
  root.style.setProperty("--accent-foreground", hslValue(dark));
  root.style.setProperty("--border", hslValue(border));
  root.style.setProperty("--input", hslValue(border));
  root.style.setProperty("--ring", hslValue(base));
  root.style.setProperty("--hero-overlay", `${base.h} 38% 11%`);
};