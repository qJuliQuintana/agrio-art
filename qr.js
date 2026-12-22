/* Código QR (modo byte, corrección M, hasta 180 caracteres). Lo usan la web y el panel para los cobros; nada sale de este navegador.
   agrioQR(texto) devuelve el SVG; agrioQR.png(texto) devuelve la imagen para descargar. */
(() => {
  const ECC = [0,10,16,26,18,24,16,18,22,22], BLQ = [0,1,1,1,2,2,4,4,4,5], TOT = [0,26,44,70,100,134,172,196,242,292], ALI = [0,[],[6,18],[6,22],[6,26],[6,30],[6,34],[6,22,38],[6,24,42],[6,26,46]];
  const mul = (a, b) => { let r = 0; for (let i = 7; i >= 0; i--){ r = (r << 1) ^ ((r >>> 7) * 0x11D); r ^= ((b >>> i) & 1) * a; } return r; };
  function resto(datos, n){
    const g = new Array(n).fill(0); g[n - 1] = 1; let raiz = 1;
    for (let i = 0; i < n; i++){ for (let j = 0; j < n; j++){ g[j] = mul(g[j], raiz); if (j + 1 < n) g[j] ^= g[j + 1]; } raiz = mul(raiz, 2); }
    const r = new Array(n).fill(0); for (const b of datos){ const f = b ^ r.shift(); r.push(0); g.forEach((c, i) => { r[i] ^= mul(c, f); }); } return r;
  }
  const FIG = [(x, y) => (x + y) % 2, (x, y) => y % 2, x => x % 3, (x, y) => (x + y) % 3, (x, y) => (Math.floor(x / 3) + Math.floor(y / 2)) % 2, (x, y) => x * y % 2 + x * y % 3, (x, y) => (x * y % 2 + x * y % 3) % 2, (x, y) => ((x + y) % 2 + x * y % 3) % 2];
  function matriz(texto){
    const by = [...new TextEncoder().encode(texto)]; let v = 1; while (v < 10 && by.length + 2 > TOT[v] - ECC[v] * BLQ[v]) v++; if (v > 9) throw new Error("QR: texto muy largo");
    const cap = TOT[v] - ECC[v] * BLQ[v], bits = []; const pon = (n, l) => { for (let i = l - 1; i >= 0; i--) bits.push((n >>> i) & 1); };
    pon(4, 4); pon(by.length, 8); by.forEach(b => pon(b, 8)); pon(0, Math.min(4, cap * 8 - bits.length)); while (bits.length % 8) bits.push(0);
    const cw = []; for (let i = 0; i < bits.length; i += 8) cw.push(parseInt(bits.slice(i, i + 8).join(""), 2)); for (let p = 0xEC; cw.length < cap; p ^= 0xEC ^ 0x11) cw.push(p);
    const nb = BLQ[v], corto = Math.floor(cap / nb), largos = cap % nb, bl = []; let k = 0;
    for (let i = 0; i < nb; i++){ const d = cw.slice(k, k += corto + (i >= nb - largos ? 1 : 0)); bl.push([d, resto(d, ECC[v])]); }
    const fin = []; for (let i = 0; i <= corto; i++) bl.forEach(([d]) => { if (i < d.length) fin.push(d[i]); }); for (let i = 0; i < ECC[v]; i++) bl.forEach(([, e]) => fin.push(e[i]));
    const N = 17 + 4 * v, m = Array.from({length:N}, () => new Array(N).fill(0)), fijo = Array.from({length:N}, () => new Array(N).fill(false));
    const f = (x, y, b) => { if (x >= 0 && y >= 0 && x < N && y < N){ m[y][x] = b ? 1 : 0; fijo[y][x] = true; } };
    for (let i = 0; i < N; i++){ f(6, i, i % 2 === 0); f(i, 6, i % 2 === 0); }
    [[3, 3], [N - 4, 3], [3, N - 4]].forEach(([cx, cy]) => { for (let y = -4; y <= 4; y++) for (let x = -4; x <= 4; x++){ const d = Math.max(Math.abs(x), Math.abs(y)); f(cx + x, cy + y, d !== 2 && d !== 4); } });
    const A = ALI[v], u = A.length - 1; A.forEach((cx, i) => A.forEach((cy, j) => { if (i === 0 && j === 0 || i === 0 && j === u || i === u && j === 0) return; for (let y = -2; y <= 2; y++) for (let x = -2; x <= 2; x++) f(cx + x, cy + y, Math.max(Math.abs(x), Math.abs(y)) !== 1); }));
    if (v >= 7){ let r = v; for (let i = 0; i < 12; i++) r = (r << 1) ^ ((r >>> 11) * 0x1F25); const b = v << 12 | r; for (let i = 0; i < 18; i++){ const a = N - 11 + i % 3, c = Math.floor(i / 3); f(a, c, b >>> i & 1); f(c, a, b >>> i & 1); } }
    const formato = (M, q) => { let r = q; for (let i = 0; i < 10; i++) r = (r << 1) ^ ((r >>> 9) * 0x537); const b = (q << 10 | r) ^ 0x5412, g = i => b >>> i & 1, s = (x, y, c) => { M[y][x] = c; };   // corrección M = 00
      for (let i = 0; i <= 5; i++) s(8, i, g(i)); s(8, 7, g(6)); s(8, 8, g(7)); s(7, 8, g(8)); for (let i = 9; i < 15; i++) s(14 - i, 8, g(i));
      for (let i = 0; i < 8; i++) s(N - 1 - i, 8, g(i)); for (let i = 8; i < 15; i++) s(8, N - 15 + i, g(i)); s(8, N - 8, 1); };
    for (let i = 0; i < 9; i++){ if (i !== 6){ fijo[i][8] = true; fijo[8][i] = true; } } for (let i = 0; i < 8; i++){ fijo[8][N - 1 - i] = true; fijo[N - 1 - i][8] = true; }
    let i = 0; for (let d = N - 1; d >= 1; d -= 2){ if (d === 6) d = 5; for (let w = 0; w < N; w++) for (let j = 0; j < 2; j++){ const x = d - j, y = (d + 1 & 2) === 0 ? N - 1 - w : w; if (!fijo[y][x] && i < fin.length * 8){ m[y][x] = fin[i >>> 3] >>> (7 - (i & 7)) & 1; i++; } } }
    const nota = M => { let p = 0, osc = 0; const li = g => { for (let a = 0; a < N; a++){ let s = ""; for (let b = 0; b < N; b++) s += g(a, b); (s.match(/0{5,}|1{5,}/g) || []).forEach(q => { p += q.length - 2; }); for (let b = 0; b + 11 <= N; b++){ const q = s.substr(b, 11); if (q === "10111010000" || q === "00001011101") p += 40; } } };
      li((a, b) => M[a][b]); li((a, b) => M[b][a]); for (let y = 0; y < N; y++) for (let x = 0; x < N; x++){ osc += M[y][x]; if (x && y && M[y][x] === M[y - 1][x] && M[y][x] === M[y][x - 1] && M[y][x] === M[y - 1][x - 1]) p += 3; } return p + Math.floor(Math.abs(osc * 20 - N * N * 10) / (N * N)) * 10; };
    let mejor = null, menos = 1e9; FIG.forEach((g, q) => { const M = m.map((fl, y) => fl.map((b, x) => fijo[y][x] ? b : b ^ (g(x, y) === 0 ? 1 : 0))); formato(M, q); const n = nota(M); if (n < menos){ menos = n; mejor = M; } });
    return mejor;
  }
  window.agrioQR = texto => { const M = matriz(texto), n = M.length + 8; let d = ""; M.forEach((fl, y) => fl.forEach((b, x) => { if (b) d += `M${x + 4} ${y + 4}h1v1h-1z`; })); return `<svg viewBox="0 0 ${n} ${n}" shape-rendering="crispEdges" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><path fill="#fff" d="M0 0h${n}v${n}H0z"/><path fill="#1C1C1D" d="${d}"/></svg>`; };
  window.agrioQR.png = (texto, lado = 900) => { const M = matriz(texto), n = M.length + 8, k = Math.ceil(lado / n), c = document.createElement("canvas"); c.width = c.height = n * k; const x = c.getContext("2d"); x.fillStyle = "#fff"; x.fillRect(0, 0, n * k, n * k); x.fillStyle = "#1C1C1D"; M.forEach((fl, y) => fl.forEach((b, i) => { if (b) x.fillRect((i + 4) * k, (y + 4) * k, k, k); })); return c.toDataURL("image/png"); };
})();
