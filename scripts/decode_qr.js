const fs = require('fs');
const PNG = require('pngjs').PNG;
const jsQR = require('jsqr');

const imagePath = 'C:\\Users\\tndls\\.gemini\\antigravity-ide\\brain\\6c884966-65db-47e6-b5fb-65b16fd4f4af\\media__1782804994096.png';

try {
  const buffer = fs.readFileSync(imagePath);
  const png = PNG.sync.read(buffer);
  const code = jsQR(png.data, png.width, png.height);

  if (code) {
    console.log('SUCCESS_DECODE:', code.data);
  } else {
    console.log('Error: Failed to locate or decode QR code in image.');
  }
} catch (err) {
  console.error('Error running decoder:', err);
}
