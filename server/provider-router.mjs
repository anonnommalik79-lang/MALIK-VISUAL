const LOCAL_DEMO_IMAGES=[
  '/assets/v7/architecture.jpg','/assets/v7/portrait1.jpg','/assets/v7/cybercity.jpg','/assets/v7/car.jpg','/assets/v7/mountain.jpg','/assets/v7/portrait2.jpg','/assets/v7/interior.jpg','/assets/v7/product.jpg','/assets/v7/nature.jpg','/assets/v7/fashion.jpg','/assets/v7/anime.jpg','/assets/v7/fantasy.jpg','/assets/v7/cyberperson.jpg','/assets/v7/portrait3.jpg','/assets/v7/astronaut.jpg'
].filter((v,i,a)=>a.indexOf(v)===i);

const cleanBase=(v='')=>v.replace(/\/+$/,'');
const cleanPath=(v='')=>v.startsWith('/')?v:`/${v}`;

function providerFromEnv(i){
  const type=process.env[`IMAGE_PROVIDER_${i}_TYPE`];
  if(!type)return null;
  return {
    id:`provider-${i}`,index:i,type:type.trim().toLowerCase(),name:process.env[`IMAGE_PROVIDER_${i}_NAME`]||`Provider ${i}`,
    baseUrl:process.env[`IMAGE_PROVIDER_${i}_BASE_URL`]||'',path:process.env[`IMAGE_PROVIDER_${i}_PATH`]||'/images/generations',endpoint:process.env[`IMAGE_PROVIDER_${i}_ENDPOINT`]||'',apiKey:process.env[`IMAGE_PROVIDER_${i}_API_KEY`]||'',
    auth:(process.env[`IMAGE_PROVIDER_${i}_AUTH`]||'bearer').toLowerCase(),apiKeyHeader:process.env[`IMAGE_PROVIDER_${i}_API_KEY_HEADER`]||'X-API-Key',authPrefix:process.env[`IMAGE_PROVIDER_${i}_AUTH_PREFIX`]??'Bearer ',
    model:process.env[`IMAGE_PROVIDER_${i}_MODEL`]||'',responseFormat:process.env[`IMAGE_PROVIDER_${i}_RESPONSE_FORMAT`]||'url',timeoutMs:Math.max(1000,Number(process.env[`IMAGE_PROVIDER_${i}_TIMEOUT_MS`]||90000)),
    extraHeaders:process.env[`IMAGE_PROVIDER_${i}_EXTRA_HEADERS`]||'',extraBody:process.env[`IMAGE_PROVIDER_${i}_EXTRA_BODY`]||''
  };
}
export function getProviders(){return Array.from({length:20},(_,n)=>providerFromEnv(n+1)).filter(Boolean).map(p=>({...p,configured:Boolean((p.type==='generic-json'?p.endpoint:p.baseUrl)&&(p.auth==='none'||p.apiKey))}))}
function looksLikeImage(v){return typeof v==='string'&&(v.startsWith('http://')||v.startsWith('https://')||v.startsWith('data:image/'))}
function extractImages(data){const out=[],seen=new Set();const visit=(v,d=0)=>{if(v==null||d>8)return;if(typeof v==='string'){if(looksLikeImage(v)&&!seen.has(v)){seen.add(v);out.push(v)}return}if(Array.isArray(v)){v.forEach(x=>visit(x,d+1));return}if(typeof v!=='object')return;if(typeof v.b64_json==='string')visit(`data:image/png;base64,${v.b64_json}`,d+1);if(typeof v.base64==='string')visit(v.base64.startsWith('data:image/')?v.base64:`data:image/png;base64,${v.base64}`,d+1);for(const k of ['url','image_url','src','image','images','data','output','outputs','result','results','artifacts','media','files'])visit(v[k],d+1)};visit(data);return out}
function ratioToSize(r='1:1'){return {'1:1':'1024x1024','16:9':'1536x1024','9:16':'1024x1536','4:5':'1024x1280','3:2':'1536x1024','4:3':'1024x768','3:4':'768x1024'}[r]||'1024x1024'}
function parseJson(v,fallback={}){if(!v)return fallback;try{return JSON.parse(v)}catch{return fallback}}
function headers(p){const h={'Content-Type':'application/json',...parseJson(p.extraHeaders,{})};if(p.auth==='none'||!p.apiKey)return h;if(p.auth==='header')h[p.apiKeyHeader]=p.apiKey;else h.Authorization=`${p.authPrefix}${p.apiKey}`;return h}
async function fetchJson(url,options,timeoutMs){const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),timeoutMs);try{const r=await fetch(url,{...options,signal:controller.signal});const raw=await r.text();let data;try{data=JSON.parse(raw)}catch{data={raw}}if(!r.ok)throw new Error(data?.error?.message||data?.error||data?.message||`HTTP ${r.status}`);return data}catch(err){if(err?.name==='AbortError')throw new Error(`Request timed out after ${Math.round(timeoutMs/1000)}s`);throw err}finally{clearTimeout(timer)}}
function enrichedPrompt(x){return [x.prompt,x.style&&`Style: ${x.style}`,x.mood&&x.mood!=='Auto'&&`Color mood: ${x.mood}`,x.lighting&&x.lighting!=='Auto'&&`Lighting: ${x.lighting}`,x.negativePrompt&&`Avoid: ${x.negativePrompt}`].filter(Boolean).join('\n')}
async function openAIImages(p,x){const url=`${cleanBase(p.baseUrl)}${cleanPath(p.path)}`;const body={model:p.model||(x.model==='MALIK AUTO'?undefined:x.model)||undefined,prompt:enrichedPrompt(x),n:Math.min(Math.max(Number(x.count)||1,1),4),size:ratioToSize(x.aspectRatio),response_format:p.responseFormat||'url',...parseJson(p.extraBody,{})};Object.keys(body).forEach(k=>body[k]===undefined&&delete body[k]);const data=await fetchJson(url,{method:'POST',headers:headers(p),body:JSON.stringify(body)},p.timeoutMs);const images=extractImages(data);if(!images.length)throw new Error('Provider returned no recognizable image URL/base64 field.');return images}
async function genericJson(p,x){const body={...x,prompt:enrichedPrompt(x),...parseJson(p.extraBody,{})};const data=await fetchJson(p.endpoint,{method:'POST',headers:headers(p),body:JSON.stringify(body)},p.timeoutMs);const images=extractImages(data);if(!images.length)throw new Error('Custom endpoint returned no recognizable image URL/base64 field.');return images}

function editProviderFromEnv(i){
  const type=process.env[`EDIT_PROVIDER_${i}_TYPE`];
  if(!type)return null;
  return {
    id:`edit-provider-${i}`,index:i,type:type.trim().toLowerCase(),name:process.env[`EDIT_PROVIDER_${i}_NAME`]||`Edit Provider ${i}`,
    endpoint:process.env[`EDIT_PROVIDER_${i}_ENDPOINT`]||'',apiKey:process.env[`EDIT_PROVIDER_${i}_API_KEY`]||'',
    auth:(process.env[`EDIT_PROVIDER_${i}_AUTH`]||'bearer').toLowerCase(),apiKeyHeader:process.env[`EDIT_PROVIDER_${i}_API_KEY_HEADER`]||'X-API-Key',authPrefix:process.env[`EDIT_PROVIDER_${i}_AUTH_PREFIX`]??'Bearer ',
    timeoutMs:Math.max(1000,Number(process.env[`EDIT_PROVIDER_${i}_TIMEOUT_MS`]||120000)),extraHeaders:process.env[`EDIT_PROVIDER_${i}_EXTRA_HEADERS`]||'',extraBody:process.env[`EDIT_PROVIDER_${i}_EXTRA_BODY`]||''
  };
}
export function getEditProviders(){return Array.from({length:10},(_,n)=>editProviderFromEnv(n+1)).filter(Boolean).map(p=>({...p,configured:Boolean(p.endpoint&&(p.auth==='none'||p.apiKey))}))}
function editHeaders(p){const h={'Content-Type':'application/json',...parseJson(p.extraHeaders,{})};if(p.auth==='none'||!p.apiKey)return h;if(p.auth==='header')h[p.apiKeyHeader]=p.apiKey;else h.Authorization=`${p.authPrefix}${p.apiKey}`;return h}
export async function editImage(payload){
  const providers=getEditProviders().filter(p=>p.configured),errors=[];
  for(const p of providers){
    try{
      if(p.type!=='generic-json')throw new Error(`Unsupported edit provider type: ${p.type}`);
      const body={...payload,...parseJson(p.extraBody,{})};
      const data=await fetchJson(p.endpoint,{method:'POST',headers:editHeaders(p),body:JSON.stringify(body)},p.timeoutMs);
      const images=extractImages(data);if(!images.length)throw new Error('Edit provider returned no recognizable image URL/base64 field.');
      return{provider:p.name,providerId:p.id,mode:'live',images,errors};
    }catch(err){errors.push(`${p.name}: ${err.message}`)}
  }
  if(String(process.env.DEMO_FALLBACK||'true').toLowerCase()!=='false')return{provider:'Demo edit fallback',providerId:'demo-edit',mode:'demo',images:[payload.image||'/assets/v7/portrait1.jpg'],errors};
  throw new Error(errors.join(' | ')||'No edit provider configured.');
}

export async function generateImage(payload){const providers=getProviders().filter(p=>p.configured),errors=[];for(const p of providers){try{let images=[];if(p.type==='openai-images'||p.type==='openai-compatible')images=await openAIImages(p,payload);else if(p.type==='generic-json')images=await genericJson(p,payload);else throw new Error(`Unsupported provider type: ${p.type}`);return{provider:p.name,providerId:p.id,mode:'live',images,errors}}catch(err){errors.push(`${p.name}: ${err.message}`)}}if(String(process.env.DEMO_FALLBACK||'true').toLowerCase()!=='false'){const count=Math.min(Math.max(Number(payload.count)||1,1),4),sum=[...String(payload.prompt||'demo')].reduce((a,c)=>a+c.charCodeAt(0),0),start=Math.abs(sum)%LOCAL_DEMO_IMAGES.length;return{provider:'Demo fallback',providerId:'demo',mode:'demo',images:Array.from({length:count},(_,i)=>LOCAL_DEMO_IMAGES[(start+i)%LOCAL_DEMO_IMAGES.length]),errors}}throw new Error(errors.join(' | ')||'No image provider configured.')}
