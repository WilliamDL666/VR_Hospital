// Exercise the production action dispatcher. No direct edits of scores or progress.
function runLesson(k,stage,retry=true,keepCaptures=false){
 const u=(cmd,ctx={})=>{checks.push(cmd);doAction(cmd,ctx)}
 const checks=[];const {shelf,readCart,park,prepPick,prepDrop,bedPickup,bedPlace}=window.moves
 const x=(v,j)=>u('x:'+v+(j===undefined?'':':'+j))
 const answer=q=>{for(const i of q.answer)x('choice',i);x('answer')}
 if(op!==k)choose(k)
 enter(stage,retry)
 if(stage===0){
  for(let [i,a] of S.goods.entries()){
   shelf(i);x('pick',i);readCart()
   for(let j=1;j<a.qty;j++)x('plus')
   x('scan');x('place')
  }
  x('check');u('submitGoods')
 }
 if(stage===1)for(let i=0;i<8;i++){x('inspect',i);x('choice',i);x('answer')}
 if(stage===2){if(screen==='film')u('media:finish');for(let i=activeArms()-1;i>=0;i--)x('fit',i);x('cover');x('submit')}
 if(stage===3){
  for(let step=0;step<15&&!S.done;step++){
   const p=assemblyPhase()
   if(p.kind==='assemble'){for(let i=0;i<activeArms();i++){x('piece',0);x('piece',1);x('piece',2)}}
   if(p.kind==='dock'){x('arm',p.arm);x('port',p.arm);for(let j=0;j<4;j++)x('latch')}
   if(p.kind==='quiz')answer(p.quiz)
   if(p.kind==='lens'||p.kind==='tool'){x('take',p.id);x('mount',p.arm)}
   if(p.kind==='white')x('key',2)
   if(p.kind==='target')u('x:key:0',{held:true})
   if(p.kind==='guard'){x('take',9);x('take',0)}
   if(S.step===step&&!S.done)break
  }
 }
 if(stage===4){
  if(!k){x('remove',0);x('tray');x('take',7);x('install',0)}
  for(let i=0;i<C.coop.length&&!S.done;i++)answer(coopQuestion())
 }
 if(stage===5){
  answer(S.poseQ)
  for(let [i,[name,num]] of S.poseData.entries()){prepPick();x('pick',i);prepDrop();for(let j=1;j<num;j++)x('plus');x('place')}
  x('review');x('confirm');if(S.points!==6)throw Error('early scores');park()
  for(let i=1;i<S.actions.length;i++){let g=poseDesc();if(g.k>=0){bedPickup();x('fromcart',g.k)}bedPlace();x('apply');if(S.step!==i+1)throw Error('step stuck '+g.tag+' '+S.held+' '+S.step+' '+msg.textContent)}
  x('finish')
 }
 if(stage===6){for(let i=0;i<3;i++)x('button',i);x('finish')}
 if(stage===7){for(let i of [4,2,3,1,0]){x('lead',i);x('plug',i);if(i===4&&!screenLive.visible)throw Error('monitor did not light up')};x('finish')}
 if(stage===8){
  park();x('mode',k?4:5);x('side',k?0:2);x('deploy')
  const nav=(dir,n)=>{
   lesson.press('nav:'+dir,{id:'hand2'})
   for(let i=0;i<n;i++)lesson.tick(.01)
   lesson.release('hand2')
  }
  const start=S.dx;nav(0,16); if(S.dx!==start)throw Error('single hand movement')
  lesson.press('enable',{id:'hand1'})
  nav(0,Math.round(Math.abs(S.dx)/.00078));nav(k?3:2,Math.round(Math.abs(S.dz)/.00078))
  lesson.release('hand1');for(let i=0;i<60;i++)lesson.tick(.01)
  x('finish')
 }
 return {k,stage,got:S.points,full:limits[stage],done:S.done,events:S.events.length,wrong:S.wrong,omits:S.omit,commands:checks.length,screen,last:S.last,step:S.step,latest:checks.slice(-5),errors:S.events.filter(o=>o.kind==='miss'),p:current===3?assemblyPhase().kind:current===5?S.mode:''}
}
module.exports={runLesson}
