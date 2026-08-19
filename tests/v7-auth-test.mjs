import {spawn} from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const dir=path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const port=39115;
const child=spawn(process.execPath,['server.mjs'],{cwd:dir,env:{...process.env,PORT:String(port)},stdio:['ignore','pipe','pipe']});
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
try{
  await sleep(650);
  const status=await fetch(`http://127.0.0.1:${port}/api/status`).then(r=>r.json());
  if(status.version!=='7.0.0')throw new Error('wrong status version');
  const email=`test-${Date.now()}@local.test`;
  const reg=await fetch(`http://127.0.0.1:${port}/api/auth/register`,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({name:'Local Test',email,password:'password123',plan:'creator'})});
  if(!reg.ok)throw new Error('register failed');
  const cookie=reg.headers.get('set-cookie')?.split(';')[0]||'';
  const gen=await fetch(`http://127.0.0.1:${port}/api/generate-image`,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({prompt:'cinematic mountain architecture',count:1})}).then(r=>r.json());
  if(!gen.images?.length)throw new Error('generation fallback failed');
  const sub=await fetch(`http://127.0.0.1:${port}/api/subscription`,{method:'POST',headers:{'content-type':'application/json','cookie':cookie},body:JSON.stringify({plan:'pro',billing:'annual'})}).then(r=>r.json());
  if(sub.user?.plan!=='pro')throw new Error('subscription demo failed');
  console.log('PASS: v7 status + auth + subscription + image router');
}finally{child.kill('SIGTERM');await sleep(120);try{const users=JSON.parse(fs.readFileSync(path.join(dir,'data/users.json'),'utf8'));fs.writeFileSync(path.join(dir,'data/users.json'),JSON.stringify(users.filter(u=>!u.email.endsWith('@local.test')),null,2))}catch{}}
