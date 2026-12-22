const {open,snap}=require('./browser.cjs'),fs=require('fs'),{runLesson}=require('./play.cjs')
;(async()=>{
 const {p,br,errors}=await open(1088,612)
 const out=[]
 try{
  await p.evaluate(src=>{qa.fast(true);qa.sound(false);qa.eval('window.moves=('+src+')();0')},''+require('./walk.cjs').learnWalk)
  for(let k=0;k<2;k++){
   for(let i=0;i<9;i++){
    try{
     const result=await p.evaluate(code=>qa.eval(code),'('+runLesson+')('+k+','+i+',true)')
     out.push(result)
     if(!result.done||result.full!==result.got){console.log('FAIL',JSON.stringify(result).slice(0,596));errors.push('incomplete '+k+'-'+i)}
     else console.log('pass',k,i,result.got,result.events)
    }catch(e){console.log('FAIL',k,i,e.stack.slice(0,628));errors.push('thrown '+k+'-'+i)}
   }
   await p.evaluate(()=>qa.doAction('menu:scores'));await snap(p,'score'+k)
  }
  const totals=await p.evaluate(()=>qa.eval('course.map((_,i)=>[total(0,i),total(1,i)])'))
  console.log('TOTALS',JSON.stringify(totals),errors.length)
  fs.writeFileSync('qa/e2e.json',JSON.stringify({out,totals,errors},null,2))
  if(errors.length>0)process.exitCode=1
 }finally{await br.close()}
})().catch(e=>{console.log(e.stack.slice(0,680));process.exit(1)})
