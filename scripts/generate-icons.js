// Generates PWA icon PNGs with square 'C' badge
import fs from 'fs';
import path from 'path';

const svgContent = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="512" height="512">
  <rect width="512" height="512" rx="96" fill="#1B1B1B" stroke="#383838" stroke-width="24"/>
  <text x="256" y="340" font-family="-apple-system, BlinkMacSystemFont, 'Inter', 'Segoe UI', Roboto, sans-serif" font-weight="900" font-size="300" fill="#F3F3F3" text-anchor="middle">C</text>
  <rect x="236" y="70" width="40" height="8" rx="4" fill="#F59E0B"/>
</svg>`;

// Ensure public directory exists
const publicDir = path.resolve('public');
if (!fs.existsSync(publicDir)) {
  fs.mkdirSync(publicDir, { recursive: true });
}

fs.writeFileSync(path.join(publicDir, 'favicon.svg'), svgContent);
console.log('Saved favicon.svg');
