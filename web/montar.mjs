// Junta React, Tailwind, ícones e fonte em um único HTML que funciona sem internet.
import { build } from "esbuild"; import { execFileSync } from "node:child_process"; import fs from "node:fs";
fs.mkdirSync("dist", { recursive: true });
execFileSync("npx", ["tailwindcss", "-i", "src/estilo.css", "-o", "dist/estilo.css", "--minify"], { stdio: "inherit" });
// Lê o .env (se existir) e entrega ao código como process.env.NOME
const env = { NODE_ENV: "production" };
if (fs.existsSync(".env")) for (const l of fs.readFileSync(".env", "utf8").split(/\r?\n/)) { const m = l.match(/^([A-Z_]+)=(.*)$/); if (m) env[m[1]] = m[2].trim(); }
if (Object.keys(env).some((k) => /SERVICE_ROLE|SECRET/.test(k))) throw new Error("Chave secreta no .env: ela ficaria exposta no app. Remova.");
const define = Object.fromEntries(Object.entries(env).map(([k, v]) => [`process.env.${k}`, JSON.stringify(v)]));
const r = await build({ entryPoints: ["src/App.jsx"], bundle: true, minify: true, write: false, format: "iife", target: "chrome100", define, legalComments: "none" });
const fonte = fs.readFileSync("node_modules/@fontsource-variable/manrope/files/manrope-latin-wght-normal.woff2").toString("base64");
const js = r.outputFiles[0].text.replace(/<\/script/gi, "<\\/script");
const icone = "data:image/svg+xml;base64," + fs.readFileSync("icone.svg").toString("base64");
const html = `<!DOCTYPE html>
<html lang="pt-BR" data-tema="escuro"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>JA Metas 2027</title><meta name="theme-color" content="#0d1017"><link rel="icon" href="${icone}">
<meta name="description" content="Gestão de metas para 2027, com roadmap, hábitos e revisões.">
<meta name="author" content="Jadilson Alves"><meta name="mobile-web-app-capable" content="yes"><meta name="apple-mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-status-bar-style" content="black"><meta name="apple-mobile-web-app-title" content="JA Metas 2027">
<link rel="manifest" href="manifest.json"><link rel="apple-touch-icon" href="icone-192.png">
<style>@font-face{font-family:"Manrope Variable";font-weight:200 800;src:url(data:font/woff2;base64,${fonte}) format("woff2")}
${fs.readFileSync("dist/estilo.css", "utf8")}</style></head>
<body><div id="app"></div><script>${js}</script></body></html>`;
fs.writeFileSync("dist/index.html", html); for (const f of fs.readdirSync("pwa")) fs.copyFileSync("pwa/" + f, "dist/" + f);
fs.rmSync("dist/estilo.css");
console.log("dist/index.html", (html.length / 1024).toFixed(0) + " KB");
