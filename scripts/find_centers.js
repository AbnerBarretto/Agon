import http from 'http';
import fs from 'fs';

const server = http.createServer((req, res) => {
  if (req.url === '/img') {
    res.writeHead(200, { 'Content-Type': 'image/png' });
    res.end(fs.readFileSync('public/anatomy/body_diagram.png'));
  } else if (req.url === '/') {
    res.writeHead(200, { 'Content-Type': 'text/html' });
    res.end(`
      <img id="im" src="/img">
      <canvas id="c"></canvas>
      <script>
        document.getElementById('im').onload = function() {
          const img = this;
          const c = document.getElementById('c');
          c.width = img.width; c.height = img.height;
          const ctx = c.getContext('2d');
          ctx.drawImage(img, 0, 0);

          const getClusters = (y) => {
            const d = ctx.getImageData(0, y, img.width, 1).data;
            const spans = [];
            let inSpan = false, start = 0;
            for (let x = 0; x < img.width; x++) {
              const isPixel = (d[x*4] < 225 || d[x*4+1] < 225 || d[x*4+2] < 225);
              if (isPixel && !inSpan) { inSpan = true; start = x; }
              else if (!isPixel && inSpan) {
                inSpan = false;
                if (x - start > 10) spans.push({ start, end: x, center: Math.round((start + x) / 2) });
              }
            }
            return spans;
          };

          const r1 = getClusters(35);
          const r2 = getClusters(290);
          fetch('/res', { method: 'POST', body: JSON.stringify({ r1, r2 }) });
        };
      </script>
    `);
  } else if (req.url === '/res') {
    let b = '';
    req.on('data', d => b += d);
    req.on('end', () => {
      console.log('CENTERS:', b);
      res.end('ok');
      setTimeout(() => process.exit(0), 500);
    });
  }
});
server.listen(3889, () => console.log('Ready on 3889'));
