import http from 'node:http';
import {spawn} from 'node:child_process';
import assert from 'node:assert/strict';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const __dirname=path.dirname(fileURLToPath(import.meta.url));
const root=path.resolve(__dirname,'..');
const mockPort=43210, appPort=43211;
const pixels=['data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=','data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///ywAAAAAAQABAAACAUwAOw=='];
const mock=http.createServer(async(req,res)=>{
  let body='';for await(const c of req)body+=c;
  if(req.url==='/edit'&&req.method==='POST'){
    const input=JSON.parse(body||'{}');assert.equal(input.operation,'relight');
    const data=JSON.stringify({image:pixels[0]});res.writeHead(200,{'content-type':'application/json'});return res.end(data);
  }
  if(req.url==='/generate'&&req.method==='POST'){
    const input=JSON.parse(body||'{}');
    assert.ok(input.prompt.includes('smoke test'));
    const count=Math.min(Math.max(Number(input.count)||1,1),4);
    const data=JSON.stringify({results:Array.from({length:count},(_,i)=>({url:pixels[i%pixels.length]}))});
    res.writeHead(200,{'content-type':'application/json'});return res.end(data);
  }
  res.writeHead(404);res.end();
});
await new Promise(r=>mock.listen(mockPort,r));
const env={...process.env,PORT:String(appPort),DEMO_FALLBACK:'false',IMAGE_PROVIDER_1_TYPE:'generic-json',IMAGE_PROVIDER_1_NAME:'Smoke Provider',IMAGE_PROVIDER_1_ENDPOINT:`http://127.0.0.1:${mockPort}/generate`,IMAGE_PROVIDER_1_AUTH:'none',EDIT_PROVIDER_1_TYPE:'generic-json',EDIT_PROVIDER_1_NAME:'Smoke Edit Provider',EDIT_PROVIDER_1_ENDPOINT:`http://127.0.0.1:${mockPort}/edit`,EDIT_PROVIDER_1_AUTH:'none'};
const child=spawn(process.execPath,['server.mjs'],{cwd:root,env,stdio:['ignore','pipe','pipe']});
let stderr='';child.stderr.on('data',d=>stderr+=d);
try{
  for(let i=0;i<60;i++){try{const r=await fetch(`http://127.0.0.1:${appPort}/api/status`);if(r.ok)break}catch{}await new Promise(r=>setTimeout(r,100))}
  const status=await (await fetch(`http://127.0.0.1:${appPort}/api/status`)).json();
  assert.equal(status.ok,true);assert.equal(status.version,'8.0.1');assert.equal(status.configuredProviders[0].name,'Smoke Provider');assert.equal(status.configuredEditProviders[0].name,'Smoke Edit Provider');
  const enhance=await (await fetch(`http://127.0.0.1:${appPort}/api/enhance-prompt`,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({prompt:'portrait in rain',style:'Cinematic'})})).json();
  assert.ok(enhance.prompt.includes('portrait in rain'));assert.ok(enhance.prompt.length>'portrait in rain'.length);
  const r=await fetch(`http://127.0.0.1:${appPort}/api/generate-image`,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({prompt:'smoke test cinematic portrait',count:2,aspectRatio:'16:9',negativePrompt:'watermark',mood:'Warm film',lighting:'Natural soft'})});
  assert.equal(r.ok,true);const data=await r.json();
  assert.equal(data.mode,'live');assert.equal(data.provider,'Smoke Provider');assert.equal(data.images.length,2);assert.ok(data.images.every(x=>x.startsWith('data:image/')));
  const er=await fetch(`http://127.0.0.1:${appPort}/api/edit-image`,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({operation:'relight',image:pixels[1],instruction:'warm light',strength:55})});assert.equal(er.ok,true);const ed=await er.json();assert.equal(ed.mode,'live');assert.equal(ed.provider,'Smoke Edit Provider');assert.ok(ed.images[0].startsWith('data:image/'));
  const home=await fetch(`http://127.0.0.1:${appPort}/`);assert.equal(home.ok,true);const html=await home.text();assert.ok(html.includes('MALIK VISUAL'));assert.ok(html.includes('v8.js'));assert.ok(html.includes('v8.css'));
  console.log('PASS: v8 PRO server + enhance + image router + edit router + live generation + frontend');
} finally {child.kill();mock.close()}
if(stderr)process.stderr.write(stderr);
