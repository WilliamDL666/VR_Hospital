import {faceScreen} from './fittings.mjs'
// 更衣的视点、门、矮柜两侧与服装状态。
import {shell,curve,group,box,tube,mat,mint,navy,metal,person,ink} from './model.mjs'
export function shoes(p,pos,clean){
 const g=group(p,pos)
 for(const s of [-1,1]){
  const f=group(g,[.072*s,0,0]),col=clean?0x27b2b6:0x3e4c5c,sole=clean?0xc7eae9:0x24364a
  shell(f,[[.001,.055,.134],[.006,.059,.143],[.021,.061,.145],[.029,.06,.144],[.035,.055,.139]],sole,0,22)
  shell(f,[[.027,.06,.143],[.034,.061,.143],[.04,.058,.14],[.043,.055,.139]],col,0,22)
  shell(f,[[.043,.054,.134],[.045,.051,.132]],clean?0x21878e:navy,0,20)
  shell(f,[[.035,.06,.102,0,.042],[.051,.062,.099,0,.043],[.073,.057,.093,0,.041],[.091,.053,.071,0,.031],[.101,.045,.047,0,.02],[.103,.036,.031,0,.013]],col,0,22)
  shell(f,[[.045,.046,.056,0,-.04],[.064,.044,.048,0,-.039],[.089,.041,.029,0,-.032],[.1,.036,.016,0,-.016]],clean?0x126878:navy,0,18)
  for(let k=-1;k<=1;k++)for(let z=0;z<2;z++){
    const y=.106-z*.006-Math.abs(k)*.002
    tube(f,[k*.022,y-.006,.034+.026*z],[k*.022,y+.001,.034+.026*z],.0054,clean?0x126170:navy)
  }
  for(const k of [-1,1])tube(f,[k*.052,.067,.002],[k*.062,.067,.002],.0084,sole)
  for(let j=0;j<4;j++)tube(f,[-.026,.049,-.049-.016*j],[.026,.049,-.049-.016*j],.0029,clean?0x4fabac:metal)
  const loop=group(f,[0,.07,.01]);loop.rotation.x=-.26
  curve(loop,[[-.056,0,0],[-.065,.009,-.042],[-.041,.006,-.119],[0,.006,-.14],[.041,.006,-.119],[.065,.009,-.042],[.056,0,0]],.007,col)
 }
 return g
}
function scanner(p) {
  box(p, [1.48, 1.31, -1.584], [0.374, 0.634, 0.134], navy, 0.04)
  box(p, [1.48, 1.302, -1.51], [0.319, 0.51, 0.035], ink, 0.019)
  faceScreen(p)
  const stroke = mat(mint, { emissive: 0x7fffd9 })
  const beam=box(p, [1.48, 1.426, -1.476], [0.25, 0.006, 0.004], stroke);beam.userData.split="scan";return beam
}

import {intake,clogs,issueGarment,vestibule} from './intake.mjs'
import {changeRoom} from './rooms.mjs'
export function preparation(shape,M){
 shape('entry',p=>{intake(p)})
 shape('front',p=>{vestibule(p);scanner(group(p,[0,0,4.88]))})
 shape('pair',p=>{const r=group(p,[-2.62,0,2.626]);r.rotation.y=Math.PI;clogs(r,[0,1.104,.011])})
 shape('homeShoes',p=>shoes(p,[0,.13,.443],false))
 for(const long of [true,false])shape(long?'long':'short',p=>issueGarment(p,long))
 shape('lockers',p=>changeRoom(p))
 for(const [key,col] of [['change',0x8d9bac],['dressedS',0x22a595],['dressedC',0x2985a3]]){
   shape(key,p=>person(p,[-.28,0,-3.131],col))
 }
}

