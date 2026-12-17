// Run: node scripts/generate-icon.js
// Generates assets/icon.png (1024x1024) for the Expo app
// Requires: npm install canvas (or sharp)
// Alternative: use the SVG below in Figma/Inkscape to export PNG

const svg = `<svg width="1024" height="1024" viewBox="0 0 1024 1024" xmlns="http://www.w3.org/2000/svg">
  <rect width="1024" height="1024" rx="180" fill="#1565C0"/>
  <rect x="140" y="320" width="510" height="300" rx="12" fill="white" opacity="0.95"/>
  <line x1="268" y1="320" x2="268" y2="620" stroke="#1565C0" stroke-width="4" opacity="0.3"/>
  <line x1="396" y1="320" x2="396" y2="620" stroke="#1565C0" stroke-width="4" opacity="0.3"/>
  <line x1="524" y1="320" x2="524" y2="620" stroke="#1565C0" stroke-width="4" opacity="0.3"/>
  <text x="395" y="440" text-anchor="middle" font-family="Arial,sans-serif" font-size="52" font-weight="700" fill="#1565C0" letter-spacing="4">CHATOS</text>
  <text x="395" y="490" text-anchor="middle" font-family="Arial,sans-serif" font-size="26" fill="#1565C0" opacity="0.6" letter-spacing="3">TRANSPORT</text>
  <rect x="650" y="390" width="225" height="230" rx="14" fill="white" opacity="0.95"/>
  <rect x="668" y="405" width="120" height="85" rx="8" fill="#1565C0" opacity="0.5"/>
  <rect x="140" y="615" width="755" height="26" rx="6" fill="white" opacity="0.4"/>
  <circle cx="250" cy="705" r="58" fill="#0D47A1"/>
  <circle cx="250" cy="705" r="20" fill="white" opacity="0.9"/>
  <circle cx="430" cy="705" r="58" fill="#0D47A1"/>
  <circle cx="430" cy="705" r="20" fill="white" opacity="0.9"/>
  <circle cx="765" cy="705" r="58" fill="#0D47A1"/>
  <circle cx="765" cy="705" r="20" fill="white" opacity="0.9"/>
  <text x="512" y="850" text-anchor="middle" font-family="Arial,sans-serif" font-size="58" font-weight="700" fill="white" letter-spacing="2">Dagstaat</text>
  <text x="512" y="900" text-anchor="middle" font-family="Arial,sans-serif" font-size="28" fill="#90CAF9" letter-spacing="6">CONTAINER</text>
</svg>`;

console.log('SVG icon content generated.');
console.log('To create PNG: paste the SVG into https://svgtopng.com or use Inkscape/Figma.');
console.log('Save as assets/icon.png at 1024x1024 pixels.');
console.log('');
console.log(svg);
