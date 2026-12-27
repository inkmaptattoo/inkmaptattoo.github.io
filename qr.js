/* Generatore di QR: copiato da js/qr.js dell'app. window.qrSVG(testo) restituisce il disegno. */
'use strict';
(function () {
  const QR = {};
  const BLK = [null, [1, 16, 0, 0, 10], [1, 28, 0, 0, 16], [1, 44, 0, 0, 26], [2, 32, 0, 0, 18], [2, 43, 0, 0, 24], [4, 27, 0, 0, 16], [4, 31, 0, 0, 18], [2, 38, 2, 39, 22], [3, 36, 2, 37, 22], [4, 43, 1, 44, 26]];
  const ALIGN = [null, [], [6, 18], [6, 22], [6, 26], [6, 30], [6, 34], [6, 22, 38], [6, 24, 42], [6, 26, 46], [6, 28, 50]];
  const gmul = (x, y) => { let z = 0; for (let i = 7; i >= 0; i--) { z = (z << 1) ^ ((z >>> 7) * 0x11d); z ^= ((y >>> i) & 1) * x; } return z & 0xff; };
  const rsDiv = (deg) => {
    const r = new Array(deg).fill(0); r[deg - 1] = 1; let root = 1;
    for (let i = 0; i < deg; i++) { for (let j = 0; j < deg; j++) { r[j] = gmul(r[j], root); if (j + 1 < deg) r[j] ^= r[j + 1]; } root = gmul(root, 2); }
    return r;
  };
  const rsRem = (data, div) => {
    const r = div.map(() => 0);
    data.forEach((b) => { const f = b ^ r.shift(); r.push(0); div.forEach((c, i) => { r[i] ^= gmul(c, f); }); });
    return r;
  };
  const bit = (x, i) => ((x >>> i) & 1) !== 0;

  QR.matrix = (text) => {
    const bytes = Array.from(new TextEncoder().encode(text));
    let ver = 0, dataCw = 0;
    for (let v = 1; v <= 10; v++) {
      const b = BLK[v], cw = b[0] * b[1] + b[2] * b[3];
      if (4 + (v < 10 ? 8 : 16) + bytes.length * 8 <= cw * 8) { ver = v; dataCw = cw; break; }
    }
    if (!ver) throw new Error('Testo troppo lungo per il QR');
    // bit dei dati
    const bits = [];
    const push = (val, n) => { for (let i = n - 1; i >= 0; i--) bits.push((val >>> i) & 1); };
    push(4, 4); push(bytes.length, ver < 10 ? 8 : 16); bytes.forEach((b) => push(b, 8));
    push(0, Math.min(4, dataCw * 8 - bits.length));
    while (bits.length % 8) bits.push(0);
    const data = [];
    for (let i = 0; i < bits.length; i += 8) data.push(bits.slice(i, i + 8).reduce((a, b) => (a << 1) | b, 0));
    for (let p = 0xec; data.length < dataCw; p ^= 0xec ^ 0x11) data.push(p);
    // blocchi + correzione, poi intreccio
    const [g1, d1, g2, d2, ec] = BLK[ver], div = rsDiv(ec), blocks = [];
    let k = 0;
    for (let i = 0; i < g1 + g2; i++) { const n = i < g1 ? d1 : d2; const dat = data.slice(k, k + n); k += n; blocks.push({ dat, ecc: rsRem(dat, div) }); }
    const all = [];
    for (let i = 0; i < Math.max(d1, d2); i++) blocks.forEach((b) => { if (i < b.dat.length) all.push(b.dat[i]); });
    for (let i = 0; i < ec; i++) blocks.forEach((b) => all.push(b.ecc[i]));
    // griglia
    const size = 17 + ver * 4;
    const mod = Array.from({ length: size }, () => new Array(size).fill(false));
    const fn = Array.from({ length: size }, () => new Array(size).fill(false));
    const set = (x, y, dark) => { if (x < 0 || y < 0 || x >= size || y >= size) return; mod[y][x] = dark; fn[y][x] = true; };
    for (let i = 0; i < size; i++) { set(6, i, i % 2 === 0); set(i, 6, i % 2 === 0); }
    const finder = (cx, cy) => { for (let dy = -4; dy <= 4; dy++) for (let dx = -4; dx <= 4; dx++) { const d = Math.max(Math.abs(dx), Math.abs(dy)); set(cx + dx, cy + dy, d !== 2 && d !== 4); } };
    finder(3, 3); finder(size - 4, 3); finder(3, size - 4);
    const al = ALIGN[ver], last = al.length - 1;
    al.forEach((ay, i) => al.forEach((ax, j) => {
      if ((i === 0 && j === 0) || (i === 0 && j === last) || (i === last && j === 0)) return;
      for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) set(ax + dx, ay + dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 1);
    }));
    const drawFormat = (mask) => {
      const dat = (0 << 3) | mask; // livello M = 00
      let rem = dat; for (let i = 0; i < 10; i++) rem = (rem << 1) ^ ((rem >>> 9) * 0x537);
      const b = ((dat << 10) | rem) ^ 0x5412;
      for (let i = 0; i <= 5; i++) set(8, i, bit(b, i));
      set(8, 7, bit(b, 6)); set(8, 8, bit(b, 7)); set(7, 8, bit(b, 8));
      for (let i = 9; i < 15; i++) set(14 - i, 8, bit(b, i));
      for (let i = 0; i < 8; i++) set(size - 1 - i, 8, bit(b, i));
      for (let i = 8; i < 15; i++) set(8, size - 15 + i, bit(b, i));
      set(8, size - 8, true);
    };
    drawFormat(0);
    if (ver >= 7) {
      let rem = ver; for (let i = 0; i < 12; i++) rem = (rem << 1) ^ ((rem >>> 11) * 0x1f25);
      const b = (ver << 12) | rem;
      for (let i = 0; i < 18; i++) { const a = size - 11 + (i % 3), c = Math.floor(i / 3); set(a, c, bit(b, i)); set(c, a, bit(b, i)); }
    }
    // dati a zig-zag
    let n = 0;
    for (let right = size - 1; right >= 1; right -= 2) {
      if (right === 6) right = 5;
      for (let vert = 0; vert < size; vert++) {
        for (let j = 0; j < 2; j++) {
          const x = right - j, up = ((right + 1) & 2) === 0, y = up ? size - 1 - vert : vert;
          if (!fn[y][x] && n < all.length * 8) { mod[y][x] = bit(all[n >>> 3], 7 - (n & 7)); n++; }
        }
      }
    }
    // maschera: provo le 8 e tengo quella con meno penalità
    const MASK = [
      (x, y) => (x + y) % 2 === 0, (x, y) => y % 2 === 0, (x) => x % 3 === 0, (x, y) => (x + y) % 3 === 0,
      (x, y) => (Math.floor(x / 3) + Math.floor(y / 2)) % 2 === 0, (x, y) => ((x * y) % 2) + ((x * y) % 3) === 0,
      (x, y) => (((x * y) % 2) + ((x * y) % 3)) % 2 === 0, (x, y) => (((x + y) % 2) + ((x * y) % 3)) % 2 === 0,
    ];
    const apply = (m) => { for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) if (!fn[y][x] && MASK[m](x, y)) mod[y][x] = !mod[y][x]; };
    const at = (x, y, col) => (col ? mod[x][y] : mod[y][x]);
    const penalty = () => {
      let p = 0, dark = 0;
      for (let col = 0; col < 2; col++) {
        for (let a = 0; a < size; a++) {
          let run = 1;
          for (let b = 1; b <= size; b++) {
            if (b < size && at(b, a, col) === at(b - 1, a, col)) run++;
            else { if (run >= 5) p += 3 + (run - 5); run = 1; }
          }
          for (let b = 0; b + 10 < size; b++) {
            const s = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((o) => (at(b + o, a, col) ? 1 : 0)).join('');
            if (s === '10111010000' || s === '00001011101') p += 40;
          }
        }
      }
      for (let y = 0; y < size - 1; y++) for (let x = 0; x < size - 1; x++) { const c = mod[y][x]; if (c === mod[y][x + 1] && c === mod[y + 1][x] && c === mod[y + 1][x + 1]) p += 3; }
      for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) if (mod[y][x]) dark++;
      p += Math.floor(Math.abs(dark * 100 / (size * size) - 50) / 5) * 10;
      return p;
    };
    let best = 0, bestP = Infinity;
    for (let m = 0; m < 8; m++) { apply(m); drawFormat(m); const pp = penalty(); if (pp < bestP) { bestP = pp; best = m; } apply(m); }
    apply(best); drawFormat(best);
    return { size, ver, mask: best, dark: (x, y) => mod[y][x] };
  };

  // QR come <path> (x, y = angolo in alto a sinistra, w = lato, colori)
  QR.path = (text, x, y, w, fg = '#1b1310') => {
    const m = QR.matrix(text), q = 4, u = w / (m.size + q * 2);
    let d = '';
    for (let r = 0; r < m.size; r++) for (let c = 0; c < m.size; c++) if (m.dark(c, r)) d += `M${(x + (c + q) * u).toFixed(2)} ${(y + (r + q) * u).toFixed(2)}h${u.toFixed(2)}v${u.toFixed(2)}h-${u.toFixed(2)}z`;
    return `<path d="${d}" fill="${fg}" shape-rendering="crispEdges"/>`;
  };
  QR.svg = (text, px = 240) => `<svg class="qr-svg" viewBox="0 0 ${px} ${px}" width="${px}" height="${px}" role="img" aria-label="Codice QR"><rect width="${px}" height="${px}" fill="#fffaf0"/>${QR.path(text, 0, 0, px)}</svg>`;
  window.qrSVG = (t) => QR.svg(t, 200);
})();
