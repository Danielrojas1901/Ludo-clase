const starts=[0,13,26,39],safe=new Set([0,8,13,21,26,34,39,47]);
function legal(p,n){return p.pieces.map((v,i)=>(v===-1?n===6:v+n<=57)&&v!==57?i:-1).filter(i=>i>=0)}
function next(r){r.roll=null;r.turn=(r.turn+1)%r.players.length}
function action(r,idx,a){
 if(r.status!=='playing')throw Error('La partida no está en curso.');
 if(idx!==r.turn)throw Error('Espera tu turno.');
 const p=r.players[idx];
 if(a.type==='roll'){
  if(r.roll!==null)throw Error('Ya registraste el resultado. Elige una ficha.');
  if(!Number.isInteger(a.value)||a.value<1||a.value>6)throw Error('Introduce un entero del 1 al 6.');
  r.roll=a.value;r.message=`${p.name} registró ${a.value}.`;
  if(!legal(p,r.roll).length){r.message+=' No hay movimientos: pasa el turno.';next(r)}
 }else if(a.type==='move'){
  if(r.roll===null||!legal(p,r.roll).includes(a.piece))throw Error('Selecciona una ficha habilitada.');
  const n=r.roll;p.pieces[a.piece]=p.pieces[a.piece]===-1?0:p.pieces[a.piece]+n;
  const v=p.pieces[a.piece];
  if(v<=51){const cell=(starts[idx]+v)%52;if(!safe.has(cell))r.players.forEach((q,j)=>{if(j!==idx)q.pieces=q.pieces.map(x=>x>=0&&x<=51&&(starts[j]+x)%52===cell?-1:x)})}
  r.message=`${p.name} movió su ficha ${a.piece+1}.`;
  if(p.pieces.every(x=>x===57)){r.status='finished';r.message=`¡${p.name} ganó!`}
  else if(n===6){r.roll=null;r.message+=' Repite por sacar 6.'}else next(r);
 }else throw Error('Acción desconocida.');
}
module.exports={legal,action,starts};
