import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import {fileURLToPath} from 'node:url';
import {generateImage,getProviders,editImage,getEditProviders} from './server/provider-router.mjs';

const __dirname=path.dirname(fileURLToPath(import.meta.url));
const publicDir=path.join(__dirname,'public');
const dataDir=path.join(__dirname,'data');
const usersFile=path.join(dataDir,'users.json');
const sessions=new Map();

function loadEnv(){
  const file=path.join(__dirname,'.env');
  if(!fs.existsSync(file))return;
  for(const raw of fs.readFileSync(file,'utf8').split(/\r?\n/)){
    const line=raw.trim();if(!line||line.startsWith('#'))continue;
    const at=line.indexOf('=');if(at<1)continue;
    const key=line.slice(0,at).trim();let value=line.slice(at+1).trim();
    if((value.startsWith('"')&&value.endsWith('"'))||(value.startsWith("'")&&value.endsWith("'")))value=value.slice(1,-1);
    if(process.env[key]===undefined)process.env[key]=value;
  }
}
loadEnv();
fs.mkdirSync(dataDir,{recursive:true});
if(!fs.existsSync(usersFile))fs.writeFileSync(usersFile,'[]','utf8');

const mime={'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'application/javascript; charset=utf-8','.mjs':'application/javascript; charset=utf-8','.json':'application/json; charset=utf-8','.jpg':'image/jpeg','.jpeg':'image/jpeg','.png':'image/png','.svg':'image/svg+xml','.webp':'image/webp','.ico':'image/x-icon'};
function sendJson(res,status,data,headers={}){const body=JSON.stringify(data);res.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Content-Length':Buffer.byteLength(body),'Cache-Control':'no-store',...headers});res.end(body)}
async function readJson(req){let body='';for await(const chunk of req){body+=chunk;if(body.length>30_000_000)throw new Error('Request too large')}return body?JSON.parse(body):{}}
function serveFile(res,file,head=false){try{const stat=fs.statSync(file);if(!stat.isFile())throw 0;res.writeHead(200,{'Content-Type':mime[path.extname(file).toLowerCase()]||'application/octet-stream','Cache-Control':'no-store, no-cache, must-revalidate, proxy-revalidate','Pragma':'no-cache','Expires':'0'});if(head)return res.end();fs.createReadStream(file).pipe(res)}catch{res.writeHead(404);res.end('Not found')}}
function enhancePrompt(prompt='',style=''){
  const base=String(prompt||'').trim();
  if(!base)return 'A refined cinematic image with a clear subject, strong composition, authentic materials, controlled light, believable depth, premium editorial art direction and high detail.';
  const extras=[];
  if(!/light|lighting|sun|shadow/i.test(base))extras.push('intentional cinematic lighting');
  if(!/texture|material|skin|surface/i.test(base))extras.push('authentic material texture');
  if(!/camera|lens|photo|photograph|frame|composition/i.test(base))extras.push('premium photographic composition');
  if(!/color|palette|grade/i.test(base))extras.push('cohesive color science');
  if(style)extras.push(`${style.toLowerCase()} art direction`);
  extras.push('realistic depth','high detail','clean visual hierarchy');
  return `${base.replace(/[,. ]+$/,'')}, ${extras.join(', ')}`;
}

// Local zero-dependency preview auth. Replace with a production identity provider before public launch.
function readUsers(){try{return JSON.parse(fs.readFileSync(usersFile,'utf8'))}catch{return []}}
function writeUsers(users){fs.writeFileSync(usersFile,JSON.stringify(users,null,2),'utf8')}
function normalizeEmail(v=''){return String(v).trim().toLowerCase()}
function hashPassword(password,salt=crypto.randomBytes(16).toString('hex')){const hash=crypto.scryptSync(password,salt,64).toString('hex');return `${salt}:${hash}`}
function verifyPassword(password,stored=''){try{const [salt,hex]=stored.split(':');if(!salt||!hex)return false;const actual=crypto.scryptSync(password,salt,64);const expected=Buffer.from(hex,'hex');return expected.length===actual.length&&crypto.timingSafeEqual(expected,actual)}catch{return false}}
function parseCookies(req){return Object.fromEntries(String(req.headers.cookie||'').split(';').map(v=>v.trim()).filter(Boolean).map(v=>{const i=v.indexOf('=');return [decodeURIComponent(i<0?v:v.slice(0,i)),decodeURIComponent(i<0?'':v.slice(i+1))]}))}
function newSession(userId){const token=crypto.randomBytes(28).toString('hex');sessions.set(token,{userId,createdAt:Date.now()});return token}
function sessionUser(req){const token=parseCookies(req).mv_session;if(!token)return null;const s=sessions.get(token);if(!s)return null;const user=readUsers().find(u=>u.id===s.userId);return user?publicUser(user):null}
function publicUser(u){return{id:u.id,name:u.name,email:u.email,plan:u.plan||'free',billing:u.billing||'monthly',createdAt:u.createdAt}}
function cookie(token,maxAge=60*60*24*30){return `mv_session=${encodeURIComponent(token||'')}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${maxAge}`}
const allowedPlans=new Set(['free','creator','pro','studio']);

const server=http.createServer(async(req,res)=>{
  const url=new URL(req.url,'http://localhost');
  if(req.method==='GET'&&url.pathname==='/api/status'){
    const providers=getProviders(),editProviders=getEditProviders();
    return sendJson(res,200,{ok:true,version:'8.0.1',configuredProviders:providers.filter(p=>p.configured).map(p=>({id:p.id,name:p.name,type:p.type,model:p.model||''})),configuredEditProviders:editProviders.filter(p=>p.configured).map(p=>({id:p.id,name:p.name,type:p.type})),demoFallback:String(process.env.DEMO_FALLBACK||'true').toLowerCase()!=='false',features:['text-to-image','reference-image-payload','20-provider-fallback','prompt-enhance','history','presets','projects','product-studio','brand-studio','edit-studio-ui','canvas-workflows','library','local-preview-auth','subscription-demo-flow','guest-mode','router-modes','settings']});
  }
  if(req.method==='GET'&&url.pathname==='/api/auth/session')return sendJson(res,200,{ok:true,user:sessionUser(req)});
  if(req.method==='POST'&&url.pathname==='/api/auth/register'){
    try{
      const body=await readJson(req),name=String(body.name||'').trim().slice(0,80),email=normalizeEmail(body.email),password=String(body.password||''),plan=allowedPlans.has(body.plan)?body.plan:'free';
      if(name.length<2)return sendJson(res,400,{error:'Enter your full name.'});
      if(!/^\S+@\S+\.\S+$/.test(email))return sendJson(res,400,{error:'Enter a valid email address.'});
      if(password.length<8)return sendJson(res,400,{error:'Password must be at least 8 characters.'});
      const users=readUsers();if(users.some(u=>u.email===email))return sendJson(res,409,{error:'An account with this email already exists.'});
      const user={id:crypto.randomUUID(),name,email,passwordHash:hashPassword(password),plan,billing:body.billing==='annual'?'annual':'monthly',createdAt:new Date().toISOString()};users.push(user);writeUsers(users);const token=newSession(user.id);
      return sendJson(res,201,{ok:true,user:publicUser(user)},{'Set-Cookie':cookie(token)});
    }catch(err){return sendJson(res,400,{error:err.message||'Could not create account.'})}
  }
  if(req.method==='POST'&&url.pathname==='/api/auth/login'){
    try{
      const body=await readJson(req),email=normalizeEmail(body.email),password=String(body.password||'');const user=readUsers().find(u=>u.email===email);
      if(!user||!verifyPassword(password,user.passwordHash))return sendJson(res,401,{error:'Incorrect email or password.'});const token=newSession(user.id);return sendJson(res,200,{ok:true,user:publicUser(user)},{'Set-Cookie':cookie(token)});
    }catch(err){return sendJson(res,400,{error:err.message||'Could not sign in.'})}
  }
  if(req.method==='POST'&&url.pathname==='/api/auth/logout'){
    const token=parseCookies(req).mv_session;if(token)sessions.delete(token);return sendJson(res,200,{ok:true},{'Set-Cookie':cookie('',0)});
  }
  if(req.method==='POST'&&url.pathname==='/api/subscription'){
    try{
      const token=parseCookies(req).mv_session,s=sessions.get(token);if(!s)return sendJson(res,401,{error:'Sign in first.'});const body=await readJson(req);if(!allowedPlans.has(body.plan))return sendJson(res,400,{error:'Unknown plan.'});
      const users=readUsers(),i=users.findIndex(u=>u.id===s.userId);if(i<0)return sendJson(res,401,{error:'Session expired.'});users[i].plan=body.plan;users[i].billing=body.billing==='annual'?'annual':'monthly';writeUsers(users);return sendJson(res,200,{ok:true,demoBilling:true,user:publicUser(users[i])});
    }catch(err){return sendJson(res,400,{error:err.message||'Could not update plan.'})}
  }
  if(req.method==='POST'&&url.pathname==='/api/enhance-prompt'){
    try{const payload=await readJson(req);return sendJson(res,200,{ok:true,prompt:enhancePrompt(payload.prompt,payload.style)})}catch(err){return sendJson(res,400,{error:err.message||'Could not enhance prompt'})}
  }
  if(req.method==='POST'&&url.pathname==='/api/edit-image'){
    try{
      const payload=await readJson(req);
      if(!payload.image)return sendJson(res,400,{error:'Image is required.'});
      const result=await editImage({operation:String(payload.operation||'edit').slice(0,60),image:payload.image,instruction:String(payload.instruction||'').slice(0,4000),strength:Math.min(Math.max(Number(payload.strength)||50,0),100)});
      return sendJson(res,200,result);
    }catch(err){return sendJson(res,502,{error:err.message||'Edit failed.'})}
  }
  if(req.method==='POST'&&url.pathname==='/api/generate-image'){
    try{
      const payload=await readJson(req);
      if(!payload.prompt||String(payload.prompt).trim().length<2)return sendJson(res,400,{error:'Prompt is required.'});
      const result=await generateImage({
        prompt:String(payload.prompt).slice(0,6000),model:payload.model||'',aspectRatio:payload.aspectRatio||'1:1',style:payload.style||'',quality:payload.quality||'standard',count:Math.min(Math.max(Number(payload.count)||1,1),4),
        referenceImage:payload.referenceImage||null,referenceImages:Array.isArray(payload.referenceImages)?payload.referenceImages.slice(0,6):[],negativePrompt:String(payload.negativePrompt||'').slice(0,4000),adherence:payload.adherence,creativity:payload.creativity,private:Boolean(payload.private),seed:payload.seed??null,styleStrength:payload.styleStrength,referenceStrength:payload.referenceStrength,mood:payload.mood||'',lighting:payload.lighting||''
      });
      return sendJson(res,200,result);
    }catch(err){return sendJson(res,502,{error:err.message||'Generation failed.'})}
  }
  if(req.method!=='GET'&&req.method!=='HEAD'){res.writeHead(405);return res.end('Method not allowed')}
  let rel=decodeURIComponent(url.pathname);if(rel==='/'||rel==='')rel='/index.html';
  const file=path.normalize(path.join(publicDir,rel));if(!file.startsWith(publicDir)){res.writeHead(403);return res.end('Forbidden')}
  if(fs.existsSync(file)&&fs.statSync(file).isFile())return serveFile(res,file,req.method==='HEAD');
  return serveFile(res,path.join(publicDir,'index.html'),req.method==='HEAD');
});
const port=Number(process.env.PORT||3810);
server.listen(port,()=>console.log(`MALIK VISUAL v8 PRO → http://localhost:${port}`));
