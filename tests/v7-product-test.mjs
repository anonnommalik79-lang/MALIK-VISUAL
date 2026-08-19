import {spawn} from 'node:child_process';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const root=path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const port=39277;
const child=spawn(process.execPath,['server.mjs'],{cwd:root,env:{...process.env,PORT:String(port)},stdio:['ignore','pipe','pipe']});
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
try{
  for(let i=0;i<50;i++){try{const r=await fetch(`http://127.0.0.1:${port}/api/status`);if(r.ok)break}catch{}await sleep(80)}
  const status=await fetch(`http://127.0.0.1:${port}/api/status`).then(r=>r.json());
  assert.equal(status.version,'7.0.0');
  for(const f of ['product-studio','brand-studio','guest-mode','router-modes','settings'])assert.ok(status.features.includes(f),`missing feature ${f}`);
  const html=await fetch(`http://127.0.0.1:${port}/`).then(r=>r.text());
  for(const token of ['data-view="product"','data-view="brand"','data-view="api-status"','data-view="settings"','id="homeComposer"','v7.css','v7.js'])assert.ok(html.includes(token),`missing html ${token}`);
  for(const file of ['/v7.css','/v7.js','/app.js','/assets/v7/hero.jpg','/assets/v7/campaign_36.jpg','/assets/v7/showcase.mp4']){const r=await fetch(`http://127.0.0.1:${port}${file}`);assert.ok(r.ok,`missing ${file}`)}
  const gen=await fetch(`http://127.0.0.1:${port}/api/generate-image`,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({prompt:'premium product campaign smoke test',model:'MALIK AUTO',style:'Product Studio',count:4,aspectRatio:'4:5'})}).then(r=>r.json());
  assert.equal(gen.mode,'demo');assert.equal(gen.images.length,4);assert.ok(gen.images.every(x=>x.startsWith('/assets/v7/')));
  const css=fs.readFileSync(path.join(root,'public','v7.css'),'utf8');assert.ok(css.includes('.v7-product-shell'));assert.ok(css.includes('.v7-brand-shell'));assert.ok(css.includes('.v7-onboarding'));assert.ok(css.includes('.v7-command-dock'));
  const js=fs.readFileSync(path.join(root,'public','v7.js'),'utf8');for(const token of ['Continue as guest','generateProduct','renderBrandBoard','renderApiStatus','openOnboarding'])assert.ok(js.includes(token),`missing js ${token}`);
  console.log('PASS: v7 product surfaces + assets + guest/auth shell + router fallback');
} finally {child.kill('SIGTERM');await sleep(100)}
