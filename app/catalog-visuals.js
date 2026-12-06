'use strict';

function applyCoverColors(cover, icon) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 32;
  const context = canvas.getContext('2d');
  if (!context) return;
  context.drawImage(icon, 0, 0, 32, 32);
  const pixels = context.getImageData(0, 0, 32, 32).data;
  const swatches = new Map();
  for (let i = 0; i < pixels.length; i += 4) {
    if (pixels[i + 3] < 200) continue;
    const rgb = [pixels[i], pixels[i + 1], pixels[i + 2]];
    const chroma = Math.max(...rgb) - Math.min(...rgb);
    const key = rgb.map(value => value >> 5).join(',');
    const swatch = swatches.get(key) ?? { rgb, score: 0 };
    swatch.score += chroma >= 45 ? 5 : 0.15;
    swatches.set(key, swatch);
  }
  const ranked = [...swatches.values()].sort((a, b) => b.score - a.score);
  const vibrant = ranked.filter(({ rgb }) => Math.max(...rgb) - Math.min(...rgb) >= 45);
  const colors = [];
  for (const { rgb } of vibrant.length ? vibrant : ranked.slice(0, 1)) {
    if (colors.some(color => Math.max(...rgb.map((value, channel) => Math.abs(value - color[channel]))) < 86)) continue;
    colors.push(rgb);
    if (colors.length === 3) break;
  }
  colors.forEach((rgb, index) => cover.style.setProperty('--cover-color-' + (index + 1), 'rgb(' + rgb.join(' ') + ')'));
}
