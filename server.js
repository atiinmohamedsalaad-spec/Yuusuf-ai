import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';
import { GoogleGenAI } from '@google/genai';
import 'dotenv/config';

const ROOT = fileURLToPath(new URL('.', import.meta.url));
const PORT = Number(process.env.PORT || 3000);
const MODEL = process.env.GEMINI_MODEL || 'gemini-3-flash-preview';
const ai = process.env.GEMINI_API_KEY ? new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY }) : null;
const hits = new Map();
const MIME = { '.html':'text/html; charset=utf-8', '.css':'text/css; charset=utf-8', '.js':'text/javascript; charset=utf-8', '.json':'application/json; charset=utf-8', '.png':'image/png', '.jpg':'image/jpeg', '.svg':'image/svg+xml' };

function json(res, status, body) {
  res.writeHead(status, { 'Content-Type':'application/json; charset=utf-8', 'Cache-Control':'no-store', 'X-Content-Type-Options':'nosniff' });
  res.end(JSON.stringify(body));
}
async function readBody(req) {
  let raw='';
  for await (const chunk of req) { raw += chunk; if (raw.length > 100_000) throw new Error('Codsiga aad buu u weyn yahay.'); }
  return JSON.parse(raw || '{}');
}
function rateLimited(ip) {
  const now=Date.now(), entry=hits.get(ip) || { start:now, count:0 };
  if (now-entry.start > 60_000) { entry.start=now; entry.count=0; }
  entry.count++; hits.set(ip,entry);
  return entry.count > 20;
}

const server=createServer(async (req,res)=>{
  const url=new URL(req.url,'http://localhost');
  if (req.method==='GET' && url.pathname==='/api/health') return json(res,200,{ok:true,configured:Boolean(ai),model:MODEL});
  if (req.method==='POST' && url.pathname==='/api/chat') {
    if (!ai) return json(res,503,{error:'Gemini API key lama dejin. Ku dar GEMINI_API_KEY gudaha .env, kadib dib u bilow server-ka.'});
    if (rateLimited(req.socket.remoteAddress || 'unknown')) return json(res,429,{error:'Codsiyo badan ayaa la diray. Sug hal daqiiqo.'});
    try {
      const body=await readBody(req);
      if (!Array.isArray(body.messages) || body.messages.length===0) return json(res,400,{error:'Fariin maqan.'});
      const contents=body.messages.slice(-24).map(m=>{
        if (!m || !['user','model'].includes(m.role) || typeof m.text!=='string') throw new Error('Qaabka fariinta sax ma aha.');
        return { role:m.role, parts:[{text:m.text.slice(0,12000)}] };
      });
      if (contents[contents.length-1].role!=='user') return json(res,400,{error:'Fariinta ugu dambaysa waa inay ka timaaddaa user.'});
      const result=await ai.models.generateContent({
        model:MODEL,
        contents,
        config:{
          systemInstruction:'You are Yuusuf AI, a helpful, honest assistant. Reply in the language used by the user. If the user writes Somali, use clear natural Somali. Explain clearly and do not claim to have performed actions you did not perform.',
          temperature:0.7,
          maxOutputTokens:2048
        }
      });
      const reply=result.text?.trim();
      if (!reply) return json(res,502,{error:'Gemini jawaab qoraal ah ma soo celin.'});
      return json(res,200,{reply,model:MODEL});
    } catch (err) {
      console.error('Gemini request failed:',err?.message || err);
      const msg=String(err?.message || 'Gemini request failed');
      return json(res,500,{error:msg.includes('API key')?'Gemini API key-ga lama aqbalin. Hubi inuu sax yahay.':'Gemini codsiga wuu fashilmay. Hubi API key-ga, internetka iyo xadka isticmaalka.'});
    }
  }
  if (req.method==='GET') {
    let pathname=decodeURIComponent(url.pathname==='/'?'/index.html':url.pathname);
    const safe=normalize(pathname).replace(/^([/\\]|\.\.(?:[/\\]|$))+/, '');
    try {
      const file=await readFile(join(ROOT,safe));
      res.writeHead(200,{'Content-Type':MIME[extname(safe)]||'application/octet-stream','X-Content-Type-Options':'nosniff'});
      return res.end(file);
    } catch { return json(res,404,{error:'Bogga lama helin.'}); }
  }
  return json(res,405,{error:'Method lama oggola.'});
});
server.listen(PORT,'0.0.0.0',()=>console.log(`Yuusuf AI running at http://localhost:${PORT} (${MODEL})`));
