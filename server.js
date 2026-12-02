const http=require('node:http'),fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const {action}=require('./game');const rooms=new Map();const colors=['Rojo','Verde','Amarillo','Azul'];
const token=()=>crypto.randomBytes(24).toString('hex');
function view(r,t){return {...r,players:r.players.map(({token,...p})=>p),controlled:r.players.flatMap((p,i)=>p.token===t?[i]:[]),you:r.players.findIndex(p=>p.token===t)}}
const server=http.createServer(async(req,res)=>{
 res.setHeader('Cache-Control','no-store');res.setHeader('X-Content-Type-Options','nosniff');
 const send=(s,x)=>{res.writeHead(s,{'Content-Type':'application/json'});res.end(JSON.stringify(x))};
 try{
 const u=new URL(req.url,'http://localhost');
 if(u.pathname.startsWith('/api/')){
 const t=req.headers.authorization?.replace('Bearer ','');
 if(req.method==='GET'){
 const r=rooms.get(u.searchParams.get('room'));if(!r||!r.players.some(p=>p.token===t))return send(404,{error:'Sala o sesión no encontrada.'});r.touched=Date.now();return send(200,view(r,t));
 }
 if(req.method!=='POST')return send(405,{error:'Método no permitido'});
 let body='';for await(const part of req){body+=part;if(body.length>4096)return send(413,{error:'Solicitud demasiado grande'})}const b=JSON.parse(body||'{}');
 const name=String(b.name||'').trim().slice(0,24);
 if(u.pathname==='/api/create'){
 if(!name)throw Error('Escribe tu nombre.');if(rooms.size>=500)throw Error('Servidor lleno.');
 let code;do{code=crypto.randomBytes(4).toString('hex').slice(0,6).toUpperCase()}while(rooms.has(code));
 const p={name,color:0,pieces:[-1,-1,-1,-1],token:token()};const r={mode:b.mode==='local'?'local':'online',code,players:[p],turn:0,roll:null,status:'waiting',message:'Agrega jugadores en esta computadora o comparte el código. Inicia con 2 a 4 jugadores.',touched:Date.now()};rooms.set(code,r);return send(200,{token:p.token,room:view(r,p.token)});
 }
 const r=rooms.get(String(b.room||'').toUpperCase());if(!r)throw Error('No existe esa sala.');r.touched=Date.now();
 if(u.pathname==='/api/join'){
 if(r.mode==='local')throw Error('Esta partida es para una sola computadora.');
 if(!name)throw Error('Escribe tu nombre.');if(r.status!=='waiting'||r.players.length===4)throw Error('La sala ya está completa o iniciada.');
 const p={name,color:r.players.length,pieces:[-1,-1,-1,-1],token:token()};r.players.push(p);return send(200,{token:p.token,room:view(r,p.token)});
 }
 const idx=r.players.findIndex(p=>p.token===t);if(idx<0)return send(403,{error:'Sesión no válida.'});
 if(u.pathname==='/api/add'){
 if(idx!==0||r.status!=='waiting'||r.players.length>=4)throw Error('Solo el creador puede agregar jugadores antes de iniciar (máximo cuatro).');
 if(!name)throw Error('Escribe el nombre del jugador.');
 r.players.push({name,color:r.players.length,pieces:[-1,-1,-1,-1],token:t});
 r.message='Jugador agregado. Puedes iniciar con 2 a 4 participantes.';
 }
 else if(u.pathname==='/api/start'){if(idx!==0||r.players.length<2||r.status!=='waiting')throw Error('Solo el creador puede iniciar con 2 a 4 jugadores.');r.status='playing';r.message='Empieza Rojo. Usa tu dado externo e introduce el resultado.'}
 else if(u.pathname==='/api/action')action(r,r.players[r.turn]?.token===t?r.turn:idx,b);
 else return send(404,{error:'Ruta desconocida'});
 return send(200,view(r,t));
 }
 const file=u.pathname==='/'?'index.html':u.pathname.slice(1);if(!['index.html','app.js','style.css'].includes(file)){res.writeHead(404);return res.end()}
 res.setHeader('Content-Type',file.endsWith('.js')?'text/javascript':file.endsWith('.css')?'text/css':'text/html; charset=utf-8');fs.createReadStream(path.join(__dirname,'public',file)).pipe(res);
 }catch(e){send(400,{error:e.message})}
});
setInterval(()=>{for(const[c,r]of rooms)if(Date.now()-r.touched>86400000)rooms.delete(c)},3600000).unref();
server.listen(process.env.PORT||3000,'0.0.0.0',()=>console.log('Ludo listo en puerto '+(process.env.PORT||3000)));
