const fs = require('fs');
const PNG = require('pngjs').PNG;
const QrCode = require('qrcode-reader');

const imagePath = 'C:\\Users\\tndls\\.gemini\\antigravity-ide\\brain\\6c884966-65db-47e6-b5fb-65b16fd4f4af\\.tempmediaStorage\\media_6c884966-65db-47e6-b5fb-65b16fd4f4af_1782803571821.png';

try {
  const buffer = fs.readFileSync(imagePath);
  const png = PNG.sync.read(buffer);

  const qr = new QrCode();
  qr.callback = function(err, value) {
    if (err) {
      console.error('QR Reader Callback Error:', err);
      return;
    }
    console.log('SUCCESS_DECODE:', value.result);
  };
  
  qr.decode({
    width: png.width,
    height: png.height,
    data: png.data
  });
} catch (err) {
  console.error('Failed to run QR Reader:', err);
}
