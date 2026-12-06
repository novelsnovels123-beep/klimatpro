const http=require('http'),fs=require('fs'),path=require('path');
const PORT=process.env.PORT||8080,DATA=process.env.DATA_DIR||path.join(__dirname,'data');
const ADMIN=process.env.ADMIN_PASSWORD,TG=process.env.TELEGRAM_BOT_TOKEN,CHAT=process.env.TELEGRAM_CHAT_ID;
fs.mkdirSync(DATA,{recursive:true});const F=path.join(DATA,'leads.json');
const load=()=>{try{return JSON.parse(fs.readFileSync(F))}catch{return[]}};
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
async function notify(l){if(!TG||!CHAT)return;try{await fetch(`https://api.telegram.org/bot${TG}/sendMessage`,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({chat_id:CHAT,text:`Новая заявка\n${l.name}\n${l.phone}${l.comment?'\n'+l.comment:''}`})})}catch(e){console.error('tg',e.message)}}
http.createServer((q,r)=>{
 if(q.method==='POST'&&q.url==='/api/lead'){let b='';q.on('data',d=>{b+=d;if(b.length>1e4)q.destroy()});q.on('end',()=>{
  try{const j=JSON.parse(b);const name=String(j.name||'').trim().slice(0,100),phone=String(j.phone||'').trim().slice(0,30),comment=String(j.comment||'').slice(0,500);
  if(!name||phone.replace(/\D/g,'').length<10){r.writeHead(400);return r.end('{"ok":false}')}
  const l={id:Date.now(),at:new Date().toISOString(),name,phone,comment};const a=load();a.unshift(l);fs.writeFileSync(F,JSON.stringify(a));notify(l);
  r.writeHead(200,{'content-type':'application/json'});r.end('{"ok":true}')}catch{r.writeHead(400);r.end('{"ok":false}')}});return}
 if(q.url.startsWith('/admin')){
  const m=(q.headers.authorization||'').split(' ')[1]||'';const pw=Buffer.from(m,'base64').toString().split(':').slice(1).join(':');
  if(!ADMIN||pw!==ADMIN){r.writeHead(401,{'www-authenticate':'Basic realm="admin"'});return r.end(ADMIN?'Auth required':'Set ADMIN_PASSWORD')}
  if(q.method==='POST'&&q.url==='/admin/delete'){let b='';q.on('data',d=>{b+=d;if(b.length>1e3)q.destroy()});q.on('end',()=>{const id=Number(new URLSearchParams(b).get('id'));fs.writeFileSync(F,JSON.stringify(load().filter(l=>l.id!==id)));r.writeHead(303,{location:'/admin'});r.end()});return}
  const a=load();r.writeHead(200,{'content-type':'text/html; charset=utf-8'});
  return r.end(`<meta charset=utf-8><meta name=viewport content="width=device-width"><body style="font-family:system-ui;max-width:800px;margin:30px auto;padding:0 16px"><h1>Заявки (${a.length})</h1><table border=1 cellpadding=8 style="border-collapse:collapse;width:100%"><tr><th>Дата<th>Имя<th>Телефон<th>Комментарий<th></tr>${a.map(l=>`<tr><td>${new Date(l.at).toLocaleString('ru-RU')}<td>${esc(l.name)}<td><a href="tel:${esc(l.phone)}">${esc(l.phone)}</a><td>${esc(l.comment)}<td><form method=post action=/admin/delete onsubmit="return confirm('Удалить заявку?')"><input type=hidden name=id value=${l.id}><button>Удалить</button></form>`).join('')}</table>`)}
 const p=q.url.split('?')[0];if(p==='/'||p==='/index.html'){r.writeHead(200,{'content-type':'text/html; charset=utf-8'});return fs.createReadStream(path.join(__dirname,'index.html')).pipe(r)}
 r.writeHead(404);r.end('Not found')
}).listen(PORT,'0.0.0.0',()=>console.log('up',PORT));
