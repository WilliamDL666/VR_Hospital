import { model } from './catalogue.mjs'
// Three.js 场景共用的材质、几何、标识及角色。长度以米为单位。
import * as T from './three.mjs'
import { RoundedBoxGeometry } from './RoundedBoxGeometry.mjs'
export { T }
export const white = 0xeff7fb,
  blue = 0x1e8496,
  navy = 0x1a344b,
  mint = 0x47dbc7,
  ink = 0x0b2537,
  metal = 0x859aa8,
  pale = 0xbfd6dd,
  cloth = 0x168ca0,
  light = 0xc6e8e7
const geometry = new Map(),
  paints = new Map(),
  labels = new Map(),
  images = new Map()
function cache(store, id, build) {
  if (!store.has(id)) store.set(id, build())
  return store.get(id)
}
const axis = new T.Vector3(0, 1, 0)
export const v = (p) => new T.Vector3(...p)
export function mat(color, options = {}) {
  if (color?.isMaterial) return color
  return cache(
    paints,
    color + JSON.stringify(options),
    () =>
      new T.MeshStandardMaterial({
        color,
        roughness: 0.53,
        metalness: color === metal ? 0.55 : 0.07,
        ...options,
      }),
  )
}
export function imageMat(file, repeat = 1) {
  return cache(images, file, () => {
    const map = Object.assign(new T.Texture(), {file})
    map.colorSpace = T.SRGBColorSpace
    map.wrapS = map.wrapT = T.RepeatWrapping
    map.repeat.set(repeat, repeat)
    map.anisotropy = 4
    return new T.MeshStandardMaterial({
      map,
      roughness: 0.47,
      metalness: 0.08,
      emissive: file === 'floor' ? 0x455961 : 0x020505,
    })
  })
}
export function group(parent, p = [0, 0, 0]) {
  const g = new T.Group()
  parent.add(g)
  g.position.set(...p)
  return g
}
function mesh(parent, geometry, color, p) {
  const obj = new T.Mesh(geometry, mat(color))
  parent.add(obj)
  obj.position.set(...p)
  obj.castShadow = true
  obj.receiveShadow = true
  return obj
}
export function box(parent, p, d, color, r = 0) {
  const key = 'b' + d.join() + 'r' + r
  const geo = cache(geometry, key, () =>
    r>=.004 ? new RoundedBoxGeometry(...d, r>.022?2:1, r) : new T.BoxGeometry(...d),
  )
  return mesh(parent, geo, color, p)
}
export function ball(parent, p, d, color) {
  const steps=Math.max(...d)<.024?10:Math.max(...d)<.058?14:20
  const geo = cache(geometry, 'sphere'+steps, () => new T.SphereGeometry(1,steps,Math.ceil(steps*.67)))
  const obj = mesh(parent, geo, color, p)
  obj.scale.set(...d)
  return obj
}
export function tube(parent, a, b, r, color, r2 = r) {
  const start = v(a),
    end = v(b),
    dir = end.clone().sub(start)
  const geo = cache(geometry, 'rod' + r + ':' + r2, () => new T.CylinderGeometry(r2, r, 1,r>.09?32:r>.046?24:r>.014?16:r>.006?10:7))
  const obj = mesh(parent, geo, color, start.lerp(end, 0.5).toArray())
  obj.scale.y = dir.length()
  obj.quaternion.setFromUnitVectors(axis, dir.normalize())
  return obj
}
export function curve(parent, points, r, color) {
  const path = new T.CatmullRomCurve3(points.map(v))
  const geo = new T.TubeGeometry(path, Math.min(40,Math.max(8,(points.length-1)*4)), r, r<.01?6:8, false)
  geo.userData.temp = true
  return mesh(parent, geo, color, [0, 0, 0])
}
export function canvasMap(w, h, draw) {
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  draw(canvas.getContext('2d'), w, h)
  const tx = new T.CanvasTexture(canvas)
  tx.colorSpace = T.SRGBColorSpace
  tx.anisotropy = 4
  return tx
}
export function plate(parent, p, d, text, bg = '#116577', color = 'white') {
  const ratio = d[0] / d[1],
    key = [ratio, text, bg, color].join('|')
  const m = cache(labels, key, () => {
    const map = canvasMap(Math.min(1536, Math.max(128, Math.round(128 * ratio))), 128, (c, w, h) => {
      c.fillStyle = bg
      c.fillRect(0, 0, w, h)
      c.fillStyle = color
      c.textAlign = 'center'
      c.textBaseline = 'middle'
      c.font = 'bold 72px LabCJK'
      c.fillText(text, w * 0.5, h * 0.52, w * 0.91)
    })
    map.userData.plateBg = bg
    return new T.MeshBasicMaterial({ map })
  })
  const obj = mesh(
    parent,
    cache(geometry, 'label', () => new T.PlaneGeometry()),
    m,
    p,
  )
  obj.castShadow = false
  obj.scale.set(d[0], d[1], 1)
  return obj
}
export function shadow(parent, p, w, d) {
  const m = cache(paints, 'shadow', () => {
    const map = canvasMap(128, 128, (c) => {
      let a = c.createRadialGradient(64, 64, 0, 64, 64, 64)
      a.addColorStop(0, 'rgba(3,25,40,.42)')
      a.addColorStop(0.55, 'rgba(3,25,40,.25)')
      a.addColorStop(1, 'rgba(3,25,40,0)')
      c.fillStyle = a
      c.fillRect(0, 0, 128, 128)
    })
    return new T.MeshBasicMaterial({ map, transparent: true, depthWrite: false })
  })
  const obj = mesh(
    parent,
    cache(geometry, 'label', () => new T.PlaneGeometry()),
    m,
    p,
  )
  obj.scale.set(w, d, 1)
  obj.rotation.x = -Math.PI / 2
  obj.castShadow = false
  return obj
}
export function room(parent, or = false) {
  const wall = or ? 0xadd2d5 : 0xd8e6ea
  box(parent, [0, -0.08, 1.35], [12, 0.16, 12], imageMat('floor', 8)).castShadow = false
  for (const [x, z, r, w] of [
    [0, -3.65, 0, 10],
    [-5, 1.35, Math.PI / 2, 10],
    [5, 1.35, -Math.PI / 2, 10],
    [0, 6.35, Math.PI, 10],
  ]) {
    const side = group(parent, [x, 0, z])
    side.rotation.y = r
    box(side, [0, 1.8, -0.06], [w, 3.6, 0.1], wall).castShadow = false
    box(side, [0, 0.59, 0.001], [w, 1.18, 0.03], or ? 0x6896a0 : 0xa6c7d1).castShadow = false
    box(side, [0, 0.07, 0.024], [w, 0.14, 0.02], navy)
    box(side, [0, 1.17, 0.03], [w, 0.05, 0.03], blue)
    for (let i = -4; i <= 4; i++)
      box(side, [i, 2.39, 0.003], [0.008, 2.37, 0.008], 0x8cafb8).castShadow = false
    // Continuous coved floor edge and a recessed light return, no wall openings.
    box(side,[0,.139,.038],[w,.013,.013],0x92adb5)
    box(side,[0,.033,.048],[w,.066,.048],0x455f6c,.02)
    box(side,[0,3.47,.066],[w,.173,.122],0x91adb5)
    box(side,[0,3.397,.13],[w,.031,.058],0x547183)
    box(side,[0,3.377,.108],[w,.012,.074],mat(0xecffff,{emissive:0xaaddff}))
    if (x !== 0) solidWall(side,or,Math.sign(x))
  }
  box(parent, [0, 3.72, 1.35], [10, 0.24, 10], 0xcbdbdf).castShadow = false
  const glow = mat(white, { emissive: 0xfaffff })
  for (let i = -4; i <= 4; i++) {
    box(parent, [i, 3.59, 1.35], [0.009, 0.012, 10], metal).castShadow = false
    box(parent, [0, 3.59, 1 + i], [10, 0.012, 0.009], metal).castShadow = false
  }
  for (const x of [-3.5, -1.5, 1.5, 3.5])
    for (const z of [-2.5, 0.5, 3.5]) {
      box(parent, [x, 3.58, z], [0.9, 0.05, 0.69], metal).castShadow = false
      box(parent, [x, 3.547, z], [0.84, 0.035, 0.63], glow).castShadow = false
    }
  ceiling(parent)
}
// 无窗墙板、密封接缝、双层防撞扶手与检修设施。
function solidWall(side, or, index) {
  const trim=or?0x37748a:0x50869a
  for(const s of [-1,1]){
    box(side,[s*2.35,.808,.058],[4.65,.161,.079],0x6b9aaa,.018)
    box(side,[s*2.35,.869,.101],[4.59,.019,.018],white)
    for(const k of [0.18,1.74,3.53,4.63])box(side,[s*k,.81,.114],[.045,.139,.035],0x466777,.008)
    box(side,[s*2.35,3.24,.055],[4.66,.079,.029],0xe9f8fa)
    box(side,[s*2.35,3.15,.026],[4.68,.016,.015],trim)
    for(let j=0;j<2;j++){
      const x=s*(1.29+j*2.35)
      box(side,[x,1.95,.017],[2.25,1.439,.03],or?0xafd2dc:0xdcecee,.011)
      box(side,[x,2.693,.037],[2.225,.019,.016],0xb2ced5)
      for(const end of [-1,1])box(side,[x+end*1.108,1.932,.036],[.013,1.4,.012],0xb1ccd0)
    }
  }
  const kit=group(side,[index>0?-1.22:1.25,1.321,.061])
  model(kit,'DIN',[0,0,0],.74)
  if(or){
    plate(side,[0,2.39,.068],[1.53,.196],index>0?'01   /   设备区':'01   /   手术区','#215668')
    for(let j=-1;j<2;j++){
      const c=group(side,[2.81+j*.275,1.65,.13])
      box(c,[0,0,0],[.215,.32,.081],white,.014)
      box(c,[0,.045,.042],[.152,.108,.01],navy)
      plate(c,[0,.045,.05],[.135,.072],['A1','A2','B1'][j+1])
      tube(c,[0,-.071,.049],[0,-.071,.079],.03,j?mint:0xf7ba51)
    }
  } else {
    model(side,'WASH',[index>0?2.5:-2.5,1.56,.102],1.04)
    plate(side,[index>0?2.5:-2.5,1.928,.062],[.55,.134],'手卫生','#186677')
  }
}
function ceiling(parent) {
  for(let side of [-1,1]){
    const x=side*2.76
    box(parent,[x,3.51,1.91],[.87,.058,1.25],0xd4e3e7,.026)
    for(let j=0;j<11;j++)box(parent,[x,3.469,1.423+j*.098],[.709,.022,.031],0x849fab)
    for(const z of [-1.25,3.48]) {
      tube(parent,[x,3.49,z],[x,3.593,z],.128,white)
      tube(parent,[x,3.465,z],[x,3.49,z],.097,pale,.113)
      tube(parent,[x,3.46,z],[x,3.47,z],.054,white)
    }
  }
  for(const i of [-1,1]){
    box(parent,[i*4.79,3.469,1.31],[.21,.22,9.91],0xc8dfe5,.046)
    box(parent,[i*4.66,3.47,1.31],[.051,.04,9.91],white)
  }
}


export function door(p, x, title, z = -3.46) {
  const set = group(p, [x, 0, z])
  for (const side of [-1, 1]) box(set, [1.135 * side, 1.26, 0], [0.1, 2.52, 0.16], navy, 0.016)
  box(set, [0, 2.5, 0], [2.35, 0.11, 0.16], navy, 0.02)
  box(set, [0, 2.66, 0.065], [2.34, 0.26, 0.12], blue, 0.03)
  plate(set, [0, 2.66, 0.128], [2.25, 0.22], title)
  box(set,[0,2.47,.128],[2.45,.099,.216],0xb1cad2,.016)
  box(set,[0,2.46,.24],[.376,.087,.024],navy,.015)
  box(set,[0,2.458,.256],[.243,.011,.008],mint,.003)
  const lamp=mat(0x74efdc,{emissive:0xaaffff})
  for(const side of [-1,1]){
    box(set,[1.137*side,1.218,.099],[.059,2.431,.051],metal,.012)
    box(set,[1.137*side,1.921,.127],[.021,.212,.015],lamp)
    for(const h of [.225,.422,2.25])tube(set,[1.137*side,h,.121],[1.137*side,h,.13],.008,navy)
    for(let i=0;i<5;i++)box(set,[side*(.983+i*.033),2.465,.238],[.017,.033,.012],0x466879)
  }
  box(set,[0,.012,.089],[2.285,.02,.152],metal)
  box(set,[0,.023,.089],[2.275,.004,.022],navy)
  const panels = [-1, 1].map((sign) => {
    const g = group(set, [sign * 0.548, 0, 0.14])
    box(g, [0, 1.22, 0], [1.087, 2.43, 0.12], 0x75bcc7, 0.025)
    box(g, [0, 1.497, .063], [.994, 1.69, .031], 0x9bcbd1, .017)
    box(g, [0, .623, .064], [1.05, .06, .028], white, .007)
    for(const dx of [-.471,.47])box(g,[dx,1.486,.084],[.009,1.61,.005],0x7caab4)
    box(g,[0,1.537,.084],[.463,.174,.021],0xadc7d0,.01)
    plate(g,[0,1.54,.098],[.436,.149],sign<0?'自 动':'平 移','#24556a')
    for(let j=0;j<2;j++)for(const side of [-1,1]){
      const u=box(g,[(.283+.059*j)*sign,1.537+side*.031,.089],[.023,.087,.009],j?0x498b93:white)
      u.rotation.z=.729*side*sign
    }
    for(const x of [-.45,.45])for(const y of [.085,.343])
      tube(g,[x,y,.072],[x,y,.081],.009,0x476572)
    for(const y of [.809,1.273]){
      tube(g,[-sign*.414,y,.077],[-sign*.414,y,.103],.046,0x4e6a73)
      tube(g,[-sign*.414,y,.104],[-sign*.414,y,.117],.04,pale)
    }
    tube(g,[-sign*.414,.882,.129],[-sign*.414,1.197,.129],.027,0x3e6b77)
    for(const y of [.874,1.2])tube(g,[-sign*.414,y,.129],[-sign*.414,y+.008,.129],.028,white)
    box(g,[-sign*.536,1.239,.086],[.021,2.389,.023],0x4b6872)
    box(g,[-sign*.544,1.228,.085],[.014,2.415,.035],0x182e3d)
    box(g, [0, 0.22, 0.067], [1.08, 0.36, 0.018], imageMat('steel'))
    for(const h of [.81,1.27])tube(g,[-sign*.414,h,.064],[-sign*.414,h,.142],.026,metal)
    for(const side of [-1,1])box(g,[side*.533,1.24,.068],[.014,2.312,.014],0x4c7681)
    box(g,[0,2.235,.093],[.917,.034,.013],0x64a9b1,.005)
    box(g,[0,.457,.069],[1.068,.042,.021],0x60939b,.005)
    tube(g, [-sign * 0.414, 0.81, 0.129], [-sign * 0.414, 1.27, 0.129], 0.024, metal)
    return g
  })
  return (t) => panels.forEach((obj, i) => (obj.userData.split=z>0?"gate"+i:null, obj.position.x = (i ? 1 : -1) * (0.548 + t * 0.98)))
}
export function cabinet(p, x, width = 1.4, z = -3.18) {
  const g = group(p, [x, 0, z])
  shadow(g, [0, 0.006, 0], width + 0.5, 1.4)
  box(g, [0, 1.17, 0], [width, 2.34, 0.65], 0xabc8d1, 0.038)
  for (const s of [-1, 1]) {
    const X = s * width * 0.248
    for (const [y, h] of [
      [0.52, 0.93],
      [1.68, 1.31],
    ]) {
      box(g, [X, y, 0.34], [width * 0.48, h, 0.045], white, 0.012)
      if (y > 1) {
        box(g, [X, y, 0.37], [width * 0.41, 1.17, 0.032], 0x4c7585)
        for (let j = 0; j < 4; j++) {
          box(g, [X, 1.16 + 0.28 * j, 0.4], [width * 0.4, 0.016, 0.03], pale)
          for (let k = 0; k < 3; k++)
            box(
              g,
              [X + (k - 1) * width * 0.112, 1.25 + j * 0.28, 0.4],
              [width * 0.095, 0.14, 0.04],
              (j + k) % 2 ? pale : blue,
              0.01,
            )
        }
      }
      tube(
        g,
        [X - s * width * 0.185, y - 0.13, 0.43],
        [X - s * width * 0.185, y + 0.13, 0.43],
        0.011,
        metal,
      )
    }
  }
}
export function wheels(g, w, d) {
  for (const x of [-w, w])
    for (const z of [-d, d]) {
      tube(g, [x, 0.055, z], [x, 0.14, z], 0.018, metal)
      tube(g, [x - 0.03, 0.06, z], [x + 0.03, 0.06, z], 0.057, navy)
      tube(g, [x - 0.032, 0.06, z], [x + 0.032, 0.06, z], 0.024, pale)
    }
}
export function cart(p, pos) {
  const g = group(p, pos)
  shadow(g, [0, 0.006, 0], 1.6, 1)
  wheels(g, 0.46, 0.26)
  for(const h of [.19,.54,.895]){
    for(let s of [-1,1]){
      box(g,[s*.488,h+.039,0],[.019,.062,.57],pale,.006)
      box(g,[0,h+.029,s*.295],[.975,.024,.011],metal,.005)
    }
  }
  for (const y of [0.19, 0.54, 0.895]) {
    box(g, [0, y, 0], [1.02, 0.044, 0.61], white, 0.014)
    box(g, [0, y - 0.035, 0.3], [0.99, 0.05, 0.02], blue)
  }
  for (const s of [-1, 1]) {
    for (const t of [-1, 1]) tube(g, [s * 0.47, 0.12, t * 0.26], [s * 0.47, 1, t * 0.26], 0.021, metal)
    tube(g, [s * 0.47, 1, -0.26], [s * 0.47, 1, 0.26], 0.027, blue)
    for(const v of [-1,1]){
      tube(g,[s*.47,1,v*.202],[s*.47,1,v*.257],.03,0x3c6678)
      tube(g,[s*.47,.93,v*.26],[s*.47,.979,v*.26],.026,0x506c77)
      box(g,[s*.444,.853,v*.307],[.054,.027,.012],pale)
    }
    for(let i=0;i<7;i++)tube(g,[s*.47,1,-.149+.047*i],[s*.47,1,-.143+.047*i],.028,0x3c7582)
  }
  return g
}
// Profiles are specified from the lowest to the highest point. The seams and
// garment folds follow the contour of each section rather than a flat card.
export function shell(g,series,c,f=0,n=28,shape){
 const pos=[],ind=[],uv=[]
 for(let i=0;i<series.length;i++){
   let [y,w,d,x=0,z=0]=series[i]
   for(let j=0;j<n;j++){
     const a=2*Math.PI*j/n, wave=1+f*(.52*Math.sin(a*7+y*9)+.27*Math.sin(a*15-y*16)+.15*Math.cos(a*21+y*28))
     let pt=[x+w*wave*Math.cos(a),y+f*.018*Math.sin(a*6+y*7),z+d*wave*Math.sin(a)]
     if(shape)pt=shape(pt,a,i)
     pos.push(...pt);uv.push(j/n,i/(series.length-1))
     let k=i*n+j,l=i*n+(j+1)%n
     if(i)ind.push(k-n,k,l,l,l-n,k-n)
   }
 }
 for(let j=1;j<n-1;j++){let b=n*(series.length-1);ind.push(0,j,j+1,b,b+j+1,b+j)}
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setIndex(ind)
 geo.computeVertexNormals()
 return mesh(g,geo,c,[0,0,0])
}
const scrubs=0x287f87,sea=0x6eccc9, porcelain=0xeaf4f3
function line(g,pts,r,col){return curve(g,pts,r,col)}
function punct(g,p,sz,col){return ball(g,p,sz,col)}
export function garment(g,u,high=false){
 const dark=new T.Color(u).multiplyScalar(.58).getHex(),hem=new T.Color(u).lerp(new T.Color(0xfcffff),.26).getHex()
 const torso=[[.767,.227,.144],[.777,.229,.145],[.79,.225,.14],[.824,.225,.137],[.894,.214,.138],[.945,.201,.139],[.962,.21,.14],[.977,.205,.136],[1.005,.193,.121],[1.069,.178,.118],[1.112,.181,.123],[1.171,.19,.138],[1.217,.198,.151],[1.252,.199,.149],[1.298,.197,.131],[1.338,.224,.115],[1.362,.221,.108],[1.387,.183,.1],[1.409,.114,.084],[1.415,.072,.068]]
 shell(g,torso,u,.055,48)
 for(const side of [-1,1]){
  const pts=[[0,1.207,.159],[side*.055,1.295,.134],[side*.095,1.381,.094],[side*.078,1.408,-.018]]
  line(g,pts,.013,dark);line(g,pts.map(([x,y,z])=>[x,y+.005,z+.004]),.008,hem)
  const x=side*.124
  box(g,[x,.896,.122],[.128,.153,.019],dark,.007).rotation.y=side*.42
  box(g,[x,.898,.128],[.121,.142,.021],u,.006).rotation.y=side*.42
  box(g,[x,.964,.14],[.12,.008,.009],hem).rotation.y=side*.42
  if(high){
    let sleeve=group(g,[side*.203,1.331,0]);sleeve.rotation.z=.279*side
    sleeveMesh(sleeve,u,u===0x2985a3,hem)
  }
 }
 box(g,[.103,1.243,.149],[.081,.089,.008],porcelain,.004).rotation.y=.31
 box(g,[.104,1.278,.155],[.081,.015,.004],dark).rotation.y=.31
 tube(g,[.095,1.291,.147],[.108,1.274,.157],.007,metal)
 for(let i=0;i<3;i++)box(g,[.111,1.249-i*.012,.152],[.036+(i%2)*.013,.003,.004],navy).rotation.y=.31
}
function sleeveMesh(g,u,long,hem){
 const sec=[[-.237,.085,.089],[-.221,.084,.088],[-.204,.083,.084],[-.152,.084,.091],[-.093,.09,.096],[-.038,.093,.102],[.003,.084,.09],[.029,.072,.076],[.049,.051,.058],[.058,.022,.024]]
 if(long)sec.unshift([-.607,.044,.044,0,.082],[-.584,.051,.051,0,.08],[-.56,.061,.06,0,.078],[-.54,.056,.06,0,.07],[-.479,.064,.068,0,.055],[-.424,.07,.067,0,.036],[-.361,.078,.074,0,.014],[-.337,.074,.076],[-.32,.078,.078],[-.305,.075,.072],[-.274,.081,.082])
 shell(g,sec,u,.062,28)
 if(long)shell(g,[[-.639,.038,.037,0,.092],[-.603,.046,.048,0,.083],[-.594,.048,.047,0,.083]],hem,.035)
 else shell(g,[[-.249,.088,.091],[-.242,.089,.093],[-.234,.088,.092]],hem,.035)
}
export function portrait(g,closed=false){
 const flesh=0xe7b596,lip=0xb57761,hair=0x392f33
 shell(g,[[-.127,.035,.043,0,.032],[-.112,.061,.072,0,.018],[-.085,.077,.088,0,.008],[-.052,.084,.098],[-.012,.09,.101],[.036,.089,.104],[.072,.085,.099],[.106,.078,.084],[.134,.05,.057],[.14,.03,.032]],flesh,0,44,([x,y,z],a)=>[x,y,z+(z>.065?.006*Math.exp(-((Math.abs(x)-.045)**2)/.0008)*Math.exp(-((y+.023)**2)/.0005):0)])
 shell(g,[[.061,.092,.112],[.071,.098,.114],[.089,.11,.126],[.119,.104,.124],[.141,.081,.086],[.149,.053,.06],[.153,.027,.035]],sea,.064,56)
 shell(g,[[.052,.09,.111],[.06,.094,.115],[.073,.096,.117],[.076,.093,.113]],0xbce7e4,.025,52)
 for(const s of [-1,1]){
   punct(g,[s*.088,-.013,-.001],[.014,.027,.016],flesh)
   punct(g,[s*.09,-.012,.011],[.006,.018,.006],lip)
   punct(g,[s*.082,.028,.02],[.011,.045,.038],hair)
   if(!closed){
     const eye=group(g,[s*.036,.012,.094]);eye.rotation.y=s*.394
     punct(eye,[0,0,0],[.017,.0058,.0038],0xfff5ee)
     punct(eye,[0,0,.003],[.0058,.006,.0026],0x493426)
     punct(eye,[0,0,.005],[.0038,.0044,.0012],0x14222c)
     punct(eye,[.002,.0024,.006],[.0012,.0012,.001],white)
     line(eye,[[-.017,0,0],[0,.005,.004],[.017,.001,0]],.0011,hair)
   }else line(g,[[s*.02,.01,.102],[s*.039,.007,.092],[s*.058,.009,.077]],.0015,hair)
   line(g,[[s*.017,.034,.104],[s*.043,.04,.093],[s*.062,.035,.076]],.0029,hair)
   line(g,[[s*.075,-.028,.068],[s*.096,.009,.005],[s*.095,-.015,-.016],[s*.069,-.094,.058]],.0028,white)
 }
 punct(g,[0,-.008,.101],[.015,.033,.018],flesh)
 // Folded fabric and the shaped bridge of the mask.
 const rows=[[-.113,.058,.101],[-.104,.066,.119],[-.08,.075,.126],[-.055,.079,.128],[-.026,.081,.125],[-.005,.079,.124]]
 const pt=(r,t)=>[r[1]*t,r[0]-.019*t*t,r[2]-.049*t*t]
 const a=[],ix=[],u=[]
 for(let i=0;i<rows.length;i++)for(let k=0;k<=20;k++){
   a.push(...pt(rows[i],k/10-1));u.push(k/20,i/5)
   let j=i*21+k;if(i&&k)ix.push(j-22,j-21,j,j-22,j,j-1)
 }
 const face=new T.BufferGeometry()
 face.setAttribute('position',new T.Float32BufferAttribute(a,3));face.setAttribute('uv',new T.Float32BufferAttribute(u,2));face.setIndex(ix);face.computeVertexNormals()
 mesh(g,face,0x9cdadf,[0,0,0])
 for(const r of rows.slice(1))line(g,[-1,-.56,0,.56,1].map(t=>pt(r,t)),.0027,porcelain)
}
export function person(p,pos,u=blue,animated=false){
 const g=group(p,pos),arms=[],hl=0xc4ebe7
 const isShort=u===0x22a595
 function split(obj,name){if(animated)obj.userData.split=animated+name}
 shadow(g,[0,.006,0],.86,.57)
 for(const s of [-1,1]){
   const leg=group(g,[s*.104,0,0])
   shell(leg,[[.096,.081,.085],[.114,.087,.095],[.132,.083,.088],[.163,.092,.093],[.203,.078,.083],[.342,.081,.084],[.408,.085,.089],[.456,.081,.099,0,.015],[.493,.089,.103,0,.01],[.524,.084,.098],[.583,.09,.108],[.718,.103,.117],[.864,.114,.123],[.9,.109,.118]],new T.Color(u).multiplyScalar(.74).getHex(),.056,24)
   shell(leg,[[.008,.067,.14,0,.049],[.025,.069,.143,0,.05],[.033,.069,.143,0,.05]],navy)
   shell(leg,[[.031,.068,.142,0,.05],[.059,.067,.139,0,.05],[.076,.064,.124,0,.046],[.115,.059,.076],[.145,.051,.067]],porcelain)
 }
 const chest=group(g);split(chest,'Body')
 garment(chest,u)
 tube(chest,[0,1.37,0],[0,1.525,0],.064,0xd69b76,.056)
 const head=group(chest,[0,1.591,0]);split(head,'Head');portrait(head)
 for(const s of [-1,1]){
   const arm=group(chest,[s*.201,1.33,0]);arm.rotation.z=s*.121
   split(arm,s===-1?'L':'R')
   sleeveMesh(arm,u,!isShort,hl)
   if(isShort)shell(arm,[[-.63,.035,.033,0,.09],[-.553,.047,.049,0,.076],[-.406,.061,.06,0,.037],[-.314,.06,.061],[-.21,.065,.068]],0xe3ae88)
   const hand=group(arm,[0,-.646,.09]);hand.rotation.x=-.22
   shell(hand,[[-.098,.023,.035],[-.077,.023,.045],[-.038,.022,.046],[.01,.031,.037],[.028,.033,.033]],hl)
   for(let i=0;i<4;i++){
     const l=[.064,.073,.077,.053][i],z=(1.5-i)*.019
     const a=[-.002*s,-.076,z],b=[-.013*s,-.076-.54*l,z],c=[-.032*s,-.076-l,z+.004]
     tube(hand,a,b,.0096,hl,.009);tube(hand,b,c,.009,hl,.008);ball(hand,c,[.008,.008,.008],hl)
   }
   tube(hand,[0,-.026,.024],[-.019*s,-.081,.061],.017,hl,.012)
   ball(hand,[-.019*s,-.081,.061],[.012,.015,.012],hl)
   arms.push(arm)
 }
 return {g,arms}
}
