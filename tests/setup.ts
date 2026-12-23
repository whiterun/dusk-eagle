import { readFileSync } from 'node:fs';

// Modul UI membaca elemen dari index.html, jadi halamannya dipasang sebelum modul permainan dimuat.
const html = readFileSync('index.html', 'utf8');
document.body.innerHTML = html.slice(html.indexOf('<body>') + 6, html.indexOf('<script'));
