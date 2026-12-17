import { model } from './catalogue.mjs'
import {cabinetTrim,workbench,fittedCart,shelfFrame} from './sterileFixtures.mjs'
// 备物货架、推车、检查台和可旋转的候选器械
import {
  group,
  box,
  ball,
  tube,
  plate,
  shadow,
  white,
  pale,
  mint,
  navy,
  blue,
  metal,
  person,
  door,
  cabinet,
  cart,
  mat,
  curve,
} from './model.mjs'
const colors = [0x269ba3, 0x477fb4, 0x778bb3, 0x199588, 0x1c6882]
export function pack(p, pos, item, i) {
  const g = group(p, pos)
  for(const x of [-.248,.248])box(g,[x,.001,.15],[.022,.217,.009],pale,.003)
  box(g,[0,.063,.149],[.312,.012,.01],pale,.002)
  box(g,[0,-.062,.152],[.125,.016,.012],metal,.004)
  for(const x of [-.141,.141])box(g,[x,-.064,.154],[.066,.008,.008],pale)
  box(g, [0, 0, 0], [0.526, 0.254, 0.298], white, 0.012)
  box(g, [0, 0.096, 0], [0.53, 0.052, 0.3], colors[i % 5], 0.004)
  box(g, [0, -0.09, 0.15], [0.512, 0.009, 0.005], colors[i % 5])
  plate(g, [0, 0.001, 0.151], [0.485, 0.091], item.name, '#ffffff', '#153e57')
  plate(g, [-0.181, 0.095, 0.153], [0.137, 0.044], item.id, '#1f5566')
  plate(g, [0, 0.13, 0], [0.31, 0.081], item.id).rotation.x = -Math.PI / 2
  for(const x of [-.254,.254])box(g,[x,.003,.152],[.008,.154,.005],0xc4d7df)
  box(g,[.193,.092,.152],[.092,.027,.006],white)
  for(let j=0;j<10;j++)box(g,[.153+j*.008,.092,.157],[j%3===0?.004:.002,.022,.003],navy)
  return g
}
// 包装和推车是独立的可到达物体。只有送达目标才写入数量。
export function stockroom(ctx) {
  const { root: p, s, point, pick, local: l } = ctx
  const c = s.role === 'C',
    items = s.task?.items || [],
    x0 = c ? -2.51 : -2.41,
    z0 = c ? 1.88 : -1.86
  const rack = group(p, [x0, 0, z0])
  const w = c ? 2.1 : 4,
    slots = c ? 2 : 6,
    rows = c ? 2 : 5,
    bottom = c ? 0.59 : 0.19
  shelfFrame(rack,w,rows,bottom)
  for (const x of [-w / 2, w / 2])
    for (const z of [-0.28, 0.28])
      box(rack, [x, bottom / 2 + rows * 0.21, z], [0.042, bottom + rows * 0.42, 0.043], metal)
  for (let i = 0; i <= rows; i++) {
    const y = bottom + i * 0.405
    if(i<rows){
      const back=0x98b6c1
      box(rack,[0,y+.196,-.269],[w-.04,.38,.023],back)
      box(rack,[0,y+.347,.163],[w-.056,.021,.213],0x7b939c)
      box(rack,[0,y+.332,.203],[w-.093,.012,.05],0xa7e8e4)
      for(let k=1;k<slots;k++)box(rack,[w*(k/slots-.5),y+.056,.037],[.014,.066,.458],pale)
    }
    for(const sign of [-1,1]){
      if(i<rows)for(let k=0;k<4;k++)box(rack,[sign*w/2,y+.064+k*.076,.303],[.019,.034,.006],navy)
      tube(rack,[sign*w/2-.031,y,.307],[sign*w/2+.031,y,.307],.016,metal)
    }
    box(rack, [0, y, 0], [w, 0.045, 0.65], white, 0.008)
    box(rack, [0, y, 0.329], [w, 0.041, 0.013], blue)
  }
  const yTop=bottom+rows*.405
  box(rack,[0,yTop+.18,.039],[1.804,.257,.07],navy,.022)
  for(const x of [-.684,.684])tube(rack,[x,yTop+.014,0],[x,yTop+.166,0],.018,metal)
  plate(
    rack,
    [0, bottom + rows * 0.405 + 0.18, 0.08],
    [1.75, 0.21],
    c ? '体 位 用 品' : '无 菌 物 品　／　取 物 架',
  )
  const selected = items.findIndex((i) => i.id === l.item)
  const offset = Math.floor(Math.max(0, selected) / (slots * rows)) * slots * rows
  const carrying = l.carry
  items.slice(offset, offset + slots * rows).forEach((item, i) => {
    const x = ((i % slots) - (slots - 1) / 2) * (c ? 0.84 : 0.65)
    const y = bottom + (rows - 1 - Math.floor(i / slots)) * 0.405 + 0.16
    const chosen = l.item === item.id,
      z = chosen ? 0.231 : 0.13
    const pkg = c ? pack(rack, [x, y, z], item, i) : group(rack,[x,y,z])
    if(chosen&&carrying&&!l.returning)pkg.position.z-=.13
    if (chosen) box(rack, [x, y - 0.139, 0.3], [0.586, 0.025, 0.36], mint)
    const act = 'grab-' + item.id
    pick(pkg, act)
    const spot = point(
      act,
      item.name,
      [x0 + x, y, z0 + z + 0.16],
      [x0 + x, z0 + 1.6],
      1.73,
      chosen && !carrying && !l.list,
    )
    spot.pkg = true
    if (chosen) spot.label = carrying ? '放回货架' : '拿取 ' + item.name + (l.amount>1?' × '+l.amount:'')
    if (chosen && carrying) spot.visible = true
    if (s.counts[item.id]) plate(pkg, [0.19, 0.093, 0.152], [0.102, 0.04], '×' + s.counts[item.id])
  })
  const tx = c ? -0.35 : 0.26,
    tz = c ? 2.4 : -0.28
  const trolley = cart(p, [tx, 0, tz])
  fittedCart(trolley,c)
  const total = Object.values(s.counts || {}).reduce((a, b) => a + b, 0)
  for (let i = 0; i < Math.min(total, 10); i++)
    box(
      trolley,
      [i % 2 === 0 ? -0.214 : 0.214, 0.968 + Math.floor(i / 2) * 0.105, 0],
      [0.4, 0.095, 0.261],
      colors[i % 5],
      0.01,
    )
  box(trolley,[0,.74,.301],[.849,.209,.031],navy,.009)
  for(const x of [-.382,.382])box(trolley,[x,.818,.283],[.032,.169,.025],metal)
  plate(trolley, [0, 0.74, 0.321], [0.79, 0.18], c ? '体 位 用 品 车' : '无 菌 备 物 车')
  if(total>0){
    const rows=items.filter(x=>s.counts[x.id]>0)
    const selectedItem=rows.find(x=>x.id===l.item)||rows[rows.length-1]
    if(selectedItem)plate(trolley,[0,1.002+Math.floor((Math.min(total,10)-1)/2)*.105,.147],[.427,.073],selectedItem.name+'  × '+s.counts[selectedItem.id],'#114352')
  }
  if (!items.length) return
  const action = carrying ? 'place-cart' : l.list && s.counts[l.item] ? 'retrieve' : 'finishCart'
  pick(trolley, action)
  point(
    action,
    carrying
      ? l.returning
        ? '放回推车'
        : '放入推车 × '+(l.amount||1)
      : action === 'retrieve'
        ? '取回 × '+(l.amount||1)
        : '核对并提交',
    [tx, 1.09, tz + 0.15],
    [tx, tz + 1.24],
    1.52,
  )
}
import {supplyDetails} from './rooms.mjs'
export function supplyRoom(ctx, s) {
  supplyDetails(ctx.root)
  const { root: p, local: l, point, animate } = ctx
  for(const x of [-3.82,3.82]){
    cabinet(p,x,1.86)
    cabinetTrim(p,x,1.86)
  }
  model(p,'WASH',[-.12,1.52,-3.503])
  const staff = person(p, [3.93, 0, -1.92],blue,"trainer")
  staff.g.rotation.y = -0.5
  animate((t) => {
    staff.arms[1].rotation.x = -0.63 + 0.28 * Math.sin(1.5 * t)
  })
  const open = door(p, 1.38, '机 器 人 手 术 室')
  if (l.trip.hall) animate(() => open(ctx.transition))
  stockroom(ctx)
  const table = group(p, [2.54, 0, -0.54])
  workbench(table)
  box(table, [0, 0.868, 0], [1.62, 0.118, 0.95], metal, 0.031)
  box(table, [0, 0.94, 0], [1.6, 0.038, 0.94], 0x186782, 0.012)
  for (const x of [-0.68, 0.68])
    for (const z of [-0.38, 0.38]) box(table, [x, 0.42, z], [0.06, 0.84, 0.06], metal)
  box(table,[0,1.37,-.521],[1.427,.239,.066],navy,.018)
  for(const s of [-1,1]){
    tube(table,[s*.64,.923,-.436],[s*.64,1.375,-.529],.02,metal)
    tube(table,[s*.68,.204,-.378],[s*.68,.204,.378],.022,metal)
    for(const v of [-1,1])box(table,[s*.674,.042,v*.377],[.096,.084,.083],navy,.012)
  }
  plate(table, [0, 1.37, -0.48], [1.37, 0.194], '器 械 识 别 台')
  if (l.trip.hall) {
    point('theatre-door', '进入手术室', [1.38, 1.38, -3.09], [1.38, -1.96], 1.46)
    return
  }
  if (!s.task) {
    for (let j = 0; j < 6; j++)
      pack(p, [-4.01 + j * 0.64, 1.57, -1.71], { id: '0' + j, name: '无菌物品' }, j)
    for (let i = 0; i < 4; i++) tool(table, [0, 1, (i - 1.5) * 0.19], i + 1, 0.62)
    if (s.stations.includes('S01'))
      point('station-S01', '术前备物', [-2.41, 1.46, -1.47], [-2.4, -0.22], 1.61)
    if (s.stations.includes('S02'))
      point('station-S02', '器械识别', [2.54, 1.15, -0.48], [2.54, 0.64], 1.59)
  } else if (s.task.kind === 'identify') {
    const index = Number(s.task.model.slice(1))
    const object = group(table, [l.tip ? -0.695 : 0, 1.116, 0])
    tool(object, [l.tip ? 0.695 : 0, 0, 0], index, 1)
    shadow(table, [0, 0.965, 0], 1.7, 0.49)
    if (l.walking) point('focus', '拿起器械', [2.54, 1.12, -0.48], [2.54, 0.64], 1.59)
    else {
      ctx.rotate(object)
      if (l.tip) ctx.look([1.907, 1.54, -0.16], [1.845, 1.116, -0.54], 24)
      else ctx.look([2.54, 1.92, 0.89], [2.54, 1.116, -0.54], 43)
    }
  }
}

export function tool(p,pos,index,scale){
  return model(p,'I'+String(index).padStart(2,'0'),pos,scale)
}

