import http from 'http';
import fs from 'fs';
import path from 'path';

const anatomyDir = path.resolve('public/anatomy');
if (!fs.existsSync(anatomyDir)) {
  fs.mkdirSync(anatomyDir, { recursive: true });
}

const server = http.createServer((req, res) => {
  if (req.method === 'GET' && req.url === '/') {
    res.writeHead(200, { 'Content-Type': 'text/html' });
    res.end(`
      <!DOCTYPE html>
      <html>
      <head><title>Slicer Precision 2</title></head>
      <body>
        <canvas id="canvas"></canvas>
        <img id="source" src="/image" style="display:none;" />
        <script>
          const img = document.getElementById('source');
          img.onload = async () => {
            const canvas = document.getElementById('canvas');
            const ctx = canvas.getContext('2d', { willReadFrequently: true });
            
            const colW = 612 / 5; // 122.4
            const W = Math.round(colW); // 122
            const H = 245;

            const getFigureData = (col, row) => {
              canvas.width = W;
              canvas.height = H;
              ctx.clearRect(0, 0, W, H);
              const sx = Math.round(col * colW);
              const sy = row === 0 ? 8 : 258;
              ctx.drawImage(img, sx, sy, W, H, 0, 0, W, H);
              return ctx.getImageData(0, 0, W, H);
            };

            const isRed = (r, g, b) => (r > 180 && g < 130 && b < 140);
            const isWhite = (r, g, b) => (r > 232 && g > 232 && b > 232);

            // 1. Raw figures
            const frontImgs = [0, 1, 2, 3, 4].map(c => getFigureData(c, 0));
            const backImgs = [0, 1, 2, 3, 4].map(c => getFigureData(c, 1));

            // Clone helper
            const cloneData = (src) => {
              const c = ctx.createImageData(W, H);
              c.data.set(src.data);
              return c;
            };

            // Clean bottom watermark from backImgs[0] (y >= 226)
            for (let y = 226; y < H; y++) {
              for (let x = 0; x < W; x++) {
                const idx = (y * W + x) * 4;
                backImgs[0].data[idx + 3] = 0;
              }
            }

            // In backImgs[1] (lower back), upper body y < 105 is 100% clean and has neutral upper back/traps/triceps/lats!
            // Clean torso watermark from backImgs[3] (glutes) and backImgs[4] (calves) using backImgs[1]:
            for (let y = 45; y < 112; y++) {
              for (let x = 0; x < W; x++) {
                const idx = (y * W + x) * 4;
                backImgs[3].data[idx] = backImgs[1].data[idx];
                backImgs[3].data[idx + 1] = backImgs[1].data[idx + 1];
                backImgs[3].data[idx + 2] = backImgs[1].data[idx + 2];
                backImgs[3].data[idx + 3] = backImgs[1].data[idx + 3];

                backImgs[4].data[idx] = backImgs[1].data[idx];
                backImgs[4].data[idx + 1] = backImgs[1].data[idx + 1];
                backImgs[4].data[idx + 2] = backImgs[1].data[idx + 2];
                backImgs[4].data[idx + 3] = backImgs[1].data[idx + 3];
              }
            }

            // Remove watermark banner artifact on outside margins (x > 98 or x < 24)
            for (const imgData of backImgs) {
              for (let y = 40; y < 125; y++) {
                for (let x = 0; x < W; x++) {
                  if (x < 22 || x > 100) {
                    const idx = (y * W + x) * 4;
                    imgData.data[idx + 3] = 0;
                  }
                }
              }
            }

            // Make background transparent
            const makeTransparent = (imgData) => {
              const d = imgData.data;
              for (let i = 0; i < d.length; i += 4) {
                if (isWhite(d[i], d[i+1], d[i+2])) {
                  d[i+3] = 0;
                }
              }
            };

            frontImgs.forEach(makeTransparent);
            backImgs.forEach(makeTransparent);

            // PERFECT Neutral Anterior Body
            // frontImgs[4] (quads) has 100% clean upper body, chest, abs, arms.
            // frontImgs[3] (abs) has 100% clean quads/legs!
            const neutralFront = cloneData(frontImgs[4]);
            for (let y = 135; y < 205; y++) {
              for (let x = 0; x < W; x++) {
                const idx = (y * W + x) * 4;
                // copy neutral quads from abs image
                neutralFront.data[idx] = frontImgs[3].data[idx];
                neutralFront.data[idx + 1] = frontImgs[3].data[idx + 1];
                neutralFront.data[idx + 2] = frontImgs[3].data[idx + 2];
                neutralFront.data[idx + 3] = frontImgs[3].data[idx + 3];
              }
            }

            // PERFECT Neutral Posterior Body
            // backImgs[1] (lower back) has 100% clean upper back, glutes, legs!
            // backImgs[0] (upper back) has 100% clean lower back!
            const neutralBack = cloneData(backImgs[1]);
            for (let y = 108; y < 148; y++) {
              for (let x = 0; x < W; x++) {
                const idx = (y * W + x) * 4;
                // copy neutral lower back from upper back image
                neutralBack.data[idx] = backImgs[0].data[idx];
                neutralBack.data[idx + 1] = backImgs[0].data[idx + 1];
                neutralBack.data[idx + 2] = backImgs[0].data[idx + 2];
                neutralBack.data[idx + 3] = backImgs[0].data[idx + 3];
              }
            }

            // Pure red muscle masks
            const extractMask = (imgData) => {
              const mask = ctx.createImageData(W, H);
              for (let i = 0; i < imgData.data.length; i += 4) {
                if (isRed(imgData.data[i], imgData.data[i+1], imgData.data[i+2])) {
                  mask.data[i] = imgData.data[i];
                  mask.data[i+1] = imgData.data[i+1];
                  mask.data[i+2] = imgData.data[i+2];
                  mask.data[i+3] = 255;
                }
              }
              return mask;
            };

            const results = {};
            const saveResult = (name, imgData) => {
              canvas.width = W;
              canvas.height = H;
              ctx.clearRect(0, 0, W, H);
              ctx.putImageData(imgData, 0, 0);
              results[name] = canvas.toDataURL('image/png');
            };

            // Standalone figures
            saveResult('figure_chest', frontImgs[0]);
            saveResult('figure_shoulders', frontImgs[1]);
            saveResult('figure_biceps', frontImgs[2]);
            saveResult('figure_abs', frontImgs[3]);
            saveResult('figure_quads', frontImgs[4]);

            saveResult('figure_back_upper', backImgs[0]);
            saveResult('figure_back_lower', backImgs[1]);
            saveResult('figure_triceps', backImgs[2]);
            saveResult('figure_glutes', backImgs[3]);
            saveResult('figure_calves', backImgs[4]);

            // Neutral bodies
            saveResult('neutral_anterior', neutralFront);
            saveResult('neutral_posterior', neutralBack);

            // Clean Masks
            saveResult('mask_chest', extractMask(frontImgs[0]));
            saveResult('mask_shoulders', extractMask(frontImgs[1]));
            saveResult('mask_biceps', extractMask(frontImgs[2]));
            saveResult('mask_abs', extractMask(frontImgs[3]));
            saveResult('mask_quads', extractMask(frontImgs[4]));

            saveResult('mask_back_upper', extractMask(backImgs[0]));
            saveResult('mask_back_lower', extractMask(backImgs[1]));
            saveResult('mask_triceps', extractMask(backImgs[2]));
            saveResult('mask_glutes', extractMask(backImgs[3]));
            saveResult('mask_calves', extractMask(backImgs[4]));

            // Send back to server
            await fetch('/save', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify(results)
            });

            document.body.innerHTML = '<h1>Clean Slicing Complete!</h1>';
          };
        </script>
      </body>
      </html>
    `);
  } else if (req.method === 'GET' && req.url === '/image') {
    const imgBuf = fs.readFileSync(path.resolve('public/anatomy/body_diagram.png'));
    res.writeHead(200, { 'Content-Type': 'image/png' });
    res.end(imgBuf);
  } else if (req.method === 'POST' && req.url === '/save') {
    let body = '';
    req.on('data', chunk => { body += chunk; });
    req.on('end', () => {
      const data = JSON.parse(body);
      for (const [name, dataUrl] of Object.entries(data)) {
        const base64 = dataUrl.split(',')[1];
        fs.writeFileSync(path.join(anatomyDir, name + '.png'), Buffer.from(base64, 'base64'));
      }
      console.log('Saved clean anatomy assets (' + Object.keys(data).length + ' files)!');
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ ok: true }));
      setTimeout(() => process.exit(0), 500);
    });
  } else {
    res.writeHead(404);
    res.end();
  }
});

server.listen(3888, () => {
  console.log('Slicer precision 2 server listening on http://localhost:3888');
});
