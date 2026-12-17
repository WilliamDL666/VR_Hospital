import {fittedDrape,tableHardware,armRear,towerTrim,workstationTrim,hoseRibs,patientHand} from './orFinish.mjs'
import {drawMonitor} from './screens.mjs'
import {displayTrim} from './fixtures.mjs'
import { model } from './catalogue.mjs'
// 手术室：四臂关节、设备塔、无菌套、病床、车体及虚拟定位。
import {
  T, shell, portrait,
  v,
  group,
  box,
  tube,
  ball,
  mat,
  shadow,
  curve,
  plate,
  imageMat,
  canvasMap,
  white,
  blue,
  pale,
  mint,
  navy,
  metal,
  cloth,
  ink,
  person,
  door,
  wheels,
  cart,
  cabinet,
} from './model.mjs'
import { tool, stockroom } from './supplies.mjs'
const socketNames = ['影像平台', '单极接口', '双极接口', '气腹接口']
const cablePaint = [0x39dae1, 0xf6c781, 0x75e1a1, 0xd1a3ef]
const groove = mat(0x143847),
  led = mat(mint, { emissive: 0x18ada9 })
const sheeting = mat(0x9adfee, { opacity: 0.47, transparent: true, depthWrite: false, roughness: 0.33 })
const padding = mat(0x5ab1bb, { roughness: 0.9 })
function screen(g, p, w, h, kind='robot') {
  box(g, p, [w, h, 0.078], navy, 0.027)
  const [x, y, z] = p
  box(g, [x, y, z + 0.043], [w * 0.927, h * 0.877, 0.023], ink, 0.006)
  displayTrim(g,p,w,h)
  const map=canvasMap(512,288,c=>drawMonitor(c,kind))
  map.userData.repeatKey='monitor-'+kind
  const m = new T.MeshBasicMaterial({ map })
  m.userData.temp = true
  box(g, [x, y, z + 0.056], [w * 0.91, h * 0.856, 0.006], m)
}
function platform(p, pos, anesthesia = false) {
  const g = group(p, pos)
  shadow(g, [0, 0.008, 0], 1.6, 1.2)
  if(anesthesia){anesthesiaWorkstation(g);return g}
  wheels(g, 0.335, 0.246)
  box(g, [0, 0.755, 0], [0.79, 1.25, 0.573], pale, 0.045)
  for (let i = 0; i < 4; i++) {
    box(g, [0, 0.361 + 0.26 * i, 0.304], [0.712, 0.225, 0.138], white, 0.023)
    box(
      g,
      [-0.108, 0.361 + 0.26 * i, 0.378],
      [0.405, 0.139, 0.025],
      i === 2 ? imageMat('device') : navy,
      0.008,
    )
    for(const s of [-1,1]){
      box(g,[s*.338,.361+.26*i,.368],[.013,.119,.013],metal)
      for(let k of [-1,1]){
        tube(g,[s*.338,.361+.26*i+k*.077,.37],[s*.338,.361+.26*i+k*.077,.377],.006,navy)
      }
    }
    for (let j = 0; j < 2; j++)
      tube(
        g,
        [0.151 + j * 0.112, 0.361 + 0.26 * i, 0.36],
        [0.151 + j * 0.112, 0.361 + 0.26 * i, 0.41],
        0.035,
        j ? metal : blue,
      )
  }
  tube(g, [0, 1.332, 0], [0, 1.727, 0], 0.046, metal)
  screen(g, [0, 1.776, 0.067], 1, 0.63,"video")
  gear(g)
  plate(g, [0, 1.338, 0.33], [0.665, 0.119], '影 像 平 台','#35516a')
  box(g,[0,.151,0],[.836,.052,.649],0x465e75,.015)
  for (const sign of [-1,1]) {
    curve(g,[[.346*sign,1.22,.172],[.457*sign,1.216,.18],[.457*sign,.836,.18],[.355*sign,.82,.174]],.015,0x768a9c)
    curve(g,[[.372*sign,1.721,.034],[.356*sign,1.545,-.129],[.278*sign,1.45,-.19],[.223*sign,1.285,-.3]],.009,0x475b6f)
  }
  return g
}
function theatreWalls(ctx) {
  const p = ctx.root
  laminarCeiling(p)
  roomFixtures(p)
  door(p, 0.06, '手 术 室    /    设 备 通 道')
  // The anesthesia unit remains separate from the movable imaging tower.
  platform(p, [-2.191, 0, -1.72], true).rotation.y = 0.21
  const staff = person(p, [-2.47, 0, 0.161], 0x328790,"nurse")
  staff.g.rotation.y = 0.94
  const doctor = person(p, [1.978, 0, -0.86], 0x3376a2,"doctor")
  doctor.g.rotation.y = -0.9
  doctor.arms[0].rotation.x = -0.28
  ctx.animate((t) => {
    doctor.arms[1].rotation.x = -0.84 + 0.24 * Math.sin(1.77 * t)
    doctor.g.position.x = 1.972 + 0.153 * Math.cos(t * 0.7)
  })
  ctx.animate((t) => {
    staff.arms[1].rotation.x = -0.49 + Math.sin(t * 1.15) * 0.16
    staff.g.position.z = 0.1 + 0.19 * Math.sin(t * 0.85)
  })
  if (ctx.s.task.kind === 'park' && !ctx.local.walking) {
    staff.g.visible = doctor.g.visible = false
  }
}
function patient(ctx) {
  const { s, root: p, local: l } = ctx
  const g = group(p, [0, 0, 0.47])
  shadow(g, [0, 0.009, 0], 2.3, 3.59)
  box(g, [0, 0.117, 0], [0.812, 0.187, 1.441], metal, 0.053)
  box(g,[0,.33,0],[.491,.36,.559],0x95a8b4,.029)
  box(g,[0,.574,0],[.397,.354,.457],0x172738,.015)
  box(g,[0,.43,.279],[.188,.068,.008],white)
  for(let i=0;i<29;i++)box(g,[-.078+i*.0055,.43,.284],[.001+i%4*.0009,.047,.002],0x344658)
  box(g, [0, 0.796, 0], [0.91, 0.103, 2.363], 0x929fa8, 0.04)
  for (const [z,l] of [[-.922,.501],[-.194,.931],[.488,.415],[.94,.464]]) {
    box(g,[0,.89,z],[.9,.098,l],0x263744,.032)
    box(g,[0,.845,z],[.897,.029,l-.006],0x445460,.012)
    for(const side of [-1,1])tube(g,[side*.448,.879,z-l/2+.018],[side*.448,.879,z+l/2-.018],.003,0x617180)
  }
  for (let i of [-1, 1]) {
    box(g, [i * 0.47, 0.813, 0], [0.039, 0.059, 2.222], metal, 0.013)
    for (let j = -1; j <= 1; j++)
      box(g, [i * 0.472, 0.772, j * 0.673], [0.06, 0.099, 0.105], white, 0.009)
  }
  const pose = s.task?.kind === 'pose' ? l.choice?.[0] : s.world.pose
  const body = group(g, [0, 1.034, -0.091])
  box(g, [0, 0.968, -0.894], [0.556, 0.092, 0.431], white, 0.042)
  const legs=[]
  patientSculpt(body,legs);frameBed(g);ctx.personRig={body,legs}
  if (s.role === 'S' || s.task?.m !== 'C01') {
    if (s.role === 'C')
      legs.forEach(({ hip }) => {
        hip.scale.set(0.85, 0.85, 0.9)
      })
    fittedDrape(g)
  }

  ctx.animate((t, f) => {
    const easing = pose === undefined ? 0 : s.task?.kind === 'pose' ? f : 1
    body.rotation.z = (pose === 0 ? 1.325 : pose === 1 ? -1.325 : 0) * easing
    body.position.y = 1.034 + (pose <= 1 ? 0.13 : 0) * easing
    for (const { hip, knee, side } of legs) {
      hip.rotation.y = side * (pose === 3 ? 0.389 : pose === 2 ? 0.61 : 0) * easing
      hip.rotation.x = pose === 2 ? -1.08 * easing : 0
      knee.rotation.x = pose === 2 ? 1.39 * easing : 0
    }
  })
}
function buildArm(p, i) {
  const x = (i - 1.5) * 0.59
  const base = group(p, [x, 2.416, 0])
  base.name = 'Arm_0' + (i + 1)
  tube(base, [0, 0, 0], [0, -0.132, 0], 0.103, metal)
  const large = group(base, [0, -0.082, 0])
  large.name = 'LargeArm'
  box(large, [0, -0.209, 0], [0.188, 0.424, 0.192], white, 0.058)
  tube(large, [0, -0.369, -0.128], [0, -0.369, 0.126], 0.111, groove)
  tube(large, [0, -0.369, 0.096], [0, -0.369, 0.145], 0.088, white)
  tube(large, [0, -0.369, 0.137], [0, -0.369, 0.155], 0.06, led)
  plate(large, [0, -0.182, 0.1], [0.096, 0.119], String(i + 1), '#ecf7fc', '#183048')
  const small = group(large, [0, -0.369, 0])
  small.name = 'SmallArm'
  box(small, [0, -0.284, 0], [0.158, 0.446, 0.182], white, 0.044)
  box(small, [0, -0.276, 0.101], [0.091, 0.234, 0.035], navy, 0.016)
  box(small, [0, -0.233, 0.121], [0.041, 0.099, 0.013], led, 0.006)
  tube(small, [0, -0.532, 0], [0, -0.475, 0], 0.084, metal)
  tube(small, [0, -0.597, 0], [0, -0.53, 0], 0.051, navy, 0.078)
  const end = group(small, [0, -0.585, 0])
  end.name = 'InstrumentSocket'
  detailFrame(p,large,small,i)
  return { large, small, end }
}
function robot(ctx) {
  const { root: p, s, local: l } = ctx,
    w = s.world,
    k = s.task?.kind
  const g = group(p, [0, 0, -1.315])
  g.name = 'RobotPatientCart'

  wheels(g, 0.471, 0.362)
  shadow(g, [0, 0.007, 0], 1.95, 1.6)
  box(g, [0, 0.229, 0], [1.17, 0.237, 0.898], navy, 0.082)
  box(g, [0, 0.391, 0], [1.059, 0.292, 0.807], white, 0.086)
  box(g, [0, 1.409, 0], [0.551, 2.134, 0.525], pale, 0.109)
  box(g, [0, 1.617, 0.272], [0.344, 1.677, 0.032], groove, 0.015)
  box(g, [0, 2.497, 0.681], [0.45, 0.181, 1.551], white, 0.054)
  screen(g, [0.412, 1.412, 0.336], 0.452, 0.285)
  const head = group(g, [0, 0, 1.394])
  box(head, [0, 2.546, 0], [2.128, 0.204, 0.476], white, 0.091)
  tube(head, [0, 2.386, 0], [0, 2.682, 0], 0.369, white)
  tube(head, [0, 2.353, 0], [0, 2.404, 0], 0.293, navy)
  tube(head, [0, 2.339, 0], [0, 2.366, 0], 0.239, led)
  g.userData.animate = true
  const arms = Array.from({ length: 4 }, (_, i) => buildArm(head, i))
  deck(head,g)
  robotFinishing(head,g)
  ctx.arms = arms
  arms.forEach(({ large, small, end }, i) => {
    if (w.drapes > i * 3 || (s.role === 'S' && s.task?.m !== 'S03')) {
      const wrap = box(small, [0, -0.294, 0], [0.213, 0.563, 0.245], sheeting, 0.062)
      wrap.name = 'Drape'
      for (const y of [-0.114, -0.424]) box(small, [0, y, 0], [0.217, 0.024, 0.238], 0x65bcd9, 0.009)
    }
    if (k === 'exchange' && i === 2 && l.removed) return
    if (w.docked.includes(i) || w.scope === i || w.mounted[i] !== undefined || w.exchanged) {
      tube(end, [0, 0, 0], [0, -0.173, 0], w.scope === i ? 0.021 : 0.012, metal)
      const loaded = w.mounted[i] !== undefined || w.scope === i || w.exchanged
      box(end, [0, 0, 0.044], [0.084, 0.111, 0.127], loaded ? blue : navy, 0.023)
      if (loaded)
        plate(
          end,
          [0, 0.009, 0.112],
          [0.078, 0.046],
          w.scope === i ? '30°' : 'I' + ((w.exchanged && i === 2 ? 7 : (w.mounted[i] ?? 0)) + 1),
        )
    }
  })
  ctx.animate((t, f) => {
    const moving = l.moving ? Math.sin(Math.PI * f) : 0
    const stage = k === 'motion' ? w.arm : -1
    arms.forEach(({ large, small }, i) => {
      const z = 1.5 - i
      large.rotation.z = z * (0.084 + (stage === 0 ? 0.25 * moving : 0))
      small.rotation.z = z * (0.245 + (stage === 1 ? 0.49 * moving : 0))
      small.rotation.x = -0.138
      if (w.docked.includes(i)) large.position.y = -0.155
    })
    if (k === 'laser') {
      g.position.z = 2.53
      g.rotation.y = Math.PI
    }
  })
  return g
}
function trigger(ctx, action, label, pos, obj, mode = 'contact') {
  if (ctx.local.walking) return
  return ctx.part(action, label, pos, obj, mode)
}
function grip(ctx, i, label, pos, obj) {
  return trigger(ctx, 'grip-' + i, label, pos, obj, 'grip')
}
function socket(ctx, i, label, pos, obj) {
  return trigger(ctx, 'socket-' + i, label, pos, obj, 'socket')
}
function tabletop(ctx) {
  const { root: p, s, look } = ctx
  const g = cart(p, [0, 0, 1.97])
  g.scale.set(1.84, 1, 1.42)
  box(p, [0, 0.93, 1.97], [1.87, 0.02, 0.878], cloth, 0.01)
  look([0, 2.05, 3.287], [0, 1.016, 1.98], 45)
  if (s.task.kind === 'drape') {
    const step = s.world.drapes,
      k = s.task.opts.indexOf(s.task.command)
    const sheet = group(p, [0, 1.005, 2.21])
    model(sheet,'M014',[0,.02,0],.92)
    grip(ctx, k, s.task.command, [0, 1.062, 2.34], sheet)
    for (let i = 0; i < 3; i++) {
      const x = (i - 1) * 0.56
      const pad = box(p, [x, 0.972, 1.775], [0.474, 0.056, 0.34], i < step % 3 ? mint : navy, 0.021)
      if (i < step % 3) box(p, [x, 1.035, 1.775], [0.4, 0.078, 0.25], sheeting, 0.02)
      socket(ctx, i, '0' + (i + 1), [x, 1.045, 1.775], pad)
    }
    plate(p, [0, 1.246, 1.58], [0.93, 0.104], '无菌操作区　／　第 ' + (Math.floor(step / 3) + 1) + ' 组')
    return
  }
  const parts = ['管状槽', '圆盘槽', '细杆槽']
  for (let i = 0; i < 3; i++) {
    const x = (i - 1) * 0.555,
      y = 1.015,
      z = 1.76
    const base = box(p, [x, 0.967, z], [0.485, 0.042, 0.34], i < s.steps ? mint : navy, 0.016)
    if (i >= s.steps) socket(ctx, i, parts[i], [x, 1.018, z], base)
    const a = i < s.steps ? x : [1, -1, 0][i] * 0.555,
      b = i < s.steps ? z : 2.2
    const r = group(p, [a, y, b])
    if (i === 1) {
      tube(r, [0, -0.037, 0], [0, 0.054, 0], 0.102, white)
      tube(r, [0, 0.054, 0], [0, 0.065, 0], 0.071, navy)
    } else {
      tube(r, [-0.188, 0, 0], [0.183, 0, 0], i ? 0.021 : 0.042, metal, i ? 0.008 : 0.045)
      tube(r, [-0.191, 0, 0], [-0.134, 0, 0], i ? 0.041 : 0.069, white)
      tube(r, [-0.138, 0, 0], [-0.105, 0, 0], i ? 0.031 : 0.059, blue)
    }
    if (i >= s.steps) grip(ctx, i, s.task.opts[i], [a, 1.023, b + 0.129], r)
    else plate(p, [a, 1.12, b - 0.12], [0.28, 0.064], '已装入')
  }
}
function connectors(ctx) {
  const { s, root: p, look } = ctx,
    w = s.world.wired
  const rack = group(p, [2.6, 0, -0.31])
  box(rack, [0, 0.893, 0], [2.246, 1.768, 0.673], pale, 0.052)
  screen(
    rack,
    [0, 2.076, 0],
    1.166,
    0.614,
    w.some(([i]) => i === 0),
  )
  for (let i = 0; i < 4; i++) {
    const y = 1.521 - i * 0.36
    box(rack, [0, y, 0.344], [2.132, 0.34, 0.08], navy, 0.023)
    const plug = group(rack, [-0.64, y, 0.458])
    tube(plug, [0, 0, -0.09], [0, 0, 0.042], 0.083, metal)
    tube(plug, [0, 0, 0.04], [0, 0, 0.088], 0.06, cablePaint[i])
    plate(rack, [-0.295, y, 0.394], [0.435, 0.134], s.task.opts[i])
    plate(rack, [0.268, y, 0.392], [0.456, 0.134], socketNames[[1, 3, 0, 2][i]], '#30566d')
    const dst = group(rack, [0.642, y, 0.449])
    tube(dst, [0, 0, -0.068], [0, 0, 0.034], 0.084, metal)
    tube(dst, [0, 0, 0.033], [0, 0, 0.041], 0.065, ink)
    const wired = w.find(([, n]) => n === i)
    if (wired) {
      tube(dst, [0, 0, 0.04], [0, 0, 0.08], 0.058, cablePaint[wired[0]])
      trigger(ctx, 'unplug-' + wired[0], '拆下', [3.5, y, 0.18], dst)
    } else socket(ctx, i, 'ABCD'[i], [3.5, y, 0.18], dst)
    if (!w.some(([n]) => n === i)) grip(ctx, i, s.task.opts[i], [1.71, y, 0.18], plug)
  }
  for (const [i, j] of w) {
    const a = 1.521 - i * 0.36,
      b = 1.521 - j * 0.36
    curve(
      rack,
      [
        [-0.64, a, 0.49],
        [-0.59, a, 0.591],
        [0, (a + b) / 2 - 0.091, 0.72],
        [0.59, b, 0.579],
        [0.642, b, 0.487],
      ],
      0.019,
      cablePaint[i],
    )
  }
  look([2.6, 1.3, 2.714], [2.6, 1.09, 0.125], 48)
}
function armWork(ctx) {
  const { s, root: p, look } = ctx
  const k = s.task.kind
  look([0, 1.81, 3.294], [0, 1.67, 0.38], 45)
  for (let i = 0; i < 4; i++) {
    const x = (i - 1.5) * 0.59
    if (k === 'dock') {
      if (s.world.docked.includes(i)) continue
      const latch = group(p, [x, 1.72, 0.26])
      box(latch, [0, 0, 0], [0.193, 0.103, 0.09], mint, 0.024)
      grip(ctx, i, i + 1 + ' 号臂', [x, 1.856, 0.33], latch)
      ctx.pick(ctx.arms[i].large, 'grip-' + i)
      const slot = tube(p, [x, 1.266, 0.65], [x, 1.365, 0.65], 0.068, blue)
      socket(ctx, i, '接口 ' + (i + 1), [x, 1.231, 0.79], slot)
    } else if (k === 'scope') {
      socket(ctx, i, i + 1 + ' 号臂', [x, 1.594, 0.32], ctx.arms[i].large)
    }
  }
  if (k === 'scope') {
    cart(p, [0, 0, 1.93])
    const scope = group(p, [0, 0.998, 1.96])
    tube(scope, [-0.416, 0, 0], [0.3, 0, 0], 0.018, metal)
    tube(scope, [0.116, 0, 0], [0.383, 0, 0], 0.063, pale)
    box(scope, [0.256, 0.047, 0], [0.109, 0.085, 0.093], navy, 0.015)
    grip(ctx, 0, '30° 内窥镜', [0, 1.085, 1.98], scope)
    look([0, 1.823, 3.674], [0, 1.465, 0.79], 53)
  }
}
function instruments(ctx) {
  const { s, look, root: p, local: l } = ctx,
    k = s.task.kind
  const g = cart(p, [-1.85, 0, 1.73])
  g.scale.set(1.94, 1, 1.48)
  box(p, [-1.85, 0.929, 1.73], [1.97, 0.023, 0.874], cloth, 0.012)
  const guard = k === 'guard',
    exchange = k === 'exchange'
  // 托盘有两排共八件可独立抓取的模型，器械台与四个接口同时可见。
  for (let i = 0; i < s.task.opts.length; i++) {
    const x = -1.85 + ((i % 4) - 1.5) * 0.473,
      z = 1.51 + Math.floor(i / 4) * 0.444
    const item = tool(p, [x, 0.985, z], i + 1, 0.375)
    item.rotation.y = Math.PI * 0.31
    if (guard) socket(ctx, i, s.task.opts[i], [x, 1.001, z + 0.095], item)
    else if (!exchange || l.removed) grip(ctx, i, s.task.opts[i], [x, 1.001, z + 0.116], item)
  }
  if (guard) {
    const cap = group(p, [-1.85, 1.18, 1.247])
    tube(cap, [-0.122, 0, 0], [0.108, 0, 0], 0.023, 0xf3c267, 0.054)
    box(p, [-1.85, 1.113, 1.254], [0.426, 0.033, 0.16], navy, 0.011)
    grip(ctx, 0, '尖端保护器', [-1.85, 1.302, 1.249], cap)
    look([-1.85, 2.27, 2.948], [-1.85, 1.012, 1.744], 45)
  } else {
    // 近距离操作时拉出器械托盘，保持原本的走动空间。
    if (!l.walking) {
      g.position.x = 0
      g.position.z = 1.965
      for (const child of p.children.slice(p.children.indexOf(g) + 1)) {
        child.position.x += 1.85
        child.position.z += 0.235
      }
      for (const m of ctx.marks) {
        m.pos.x += 1.85
        m.pos.z += 0.235
      }
      for (let i = 0; i < 4; i++) {
        const x = (i - 1.5) * 0.59
        if (!exchange) socket(ctx, i, i + 1 + ' 号臂', [x, 1.58, 0.31], ctx.arms[i].large)
        else if (i === 2) {
          if (!l.removed) trigger(ctx, 'remove', '取下原器械', [x, 1.52, 0.35], ctx.arms[i].large)
          else socket(ctx, i, '空接口', [x, 1.53, 0.35], ctx.arms[i].large)
        }
      }
    }
    look([0, 2.025, 3.92], [0, 1.415, 1.02], 49)
  }
}
function devices(ctx) {
  const { root: p, look, s, local: l } = ctx,
    k = s.task.kind
  if (k === 'motion') {
    look([0, 1.712, 2.86], [0, 1.862, 0.12], 42)
    for (let i = 0; i < 3; i++) {
      const x = [-0.885, -0.789, 0.9][i],
        y = [2.152, 1.684, 1.68][i]
      const key = tube(p, [x, y, 0.198], [x, y, 0.258], 0.046, i === 2 ? metal : mint)
      trigger(ctx, 'device-' + i, s.task.opts[i], [x + (i === 2 ? 0.236 : -0.236), y, 0.27], key)
    }
    return
  }
  if (k === 'pose') {
    const board = group(p, [0.756, 0.98, 0.54])
    board.rotation.y = Math.PI / 2
    box(board, [0, 0, 0], [1.35, 0.476, 0.098], navy, 0.031)
    for (let i = 0; i < 4; i++) {
      const x = (i - 1.5) * 0.309
      const key = box(
        board,
        [x, 0.074, 0.071],
        [0.285, 0.172, 0.047],
        l.choice[0] === i ? mint : pale,
        0.019,
      )
      trigger(ctx, 'device-' + i, s.task.opts[i], [0.845, 1.045, 0.54 - x], key)
    }
    if (l.choice.length) trigger(ctx, 'commit', '确认体位', [0.865, 0.79, 0.54])
    look([3.26, 2.41, 0.54], [0, 1.115, 0.54], 43)
    return
  }
  const px = 0.64,
    pz = 1.772
  const screenBox = group(p, [px, 0, pz])
  box(screenBox, [0, 0.692, -0.067], [0.13, 1.377, 0.11], metal, 0.025)
  box(screenBox, [0, 1.404, 0], [1.051, 0.829, 0.089], navy, 0.039)
  plate(screenBox, [0, 1.754, 0.047], [0.908, 0.071], 'ROBOTIC  SYSTEM   /   SIMULATION', '#0e5367')
  for (let i = 0; i < 3; i++) {
    const y = 1.598 - i * 0.172
    const b = box(
      screenBox,
      [0, y, 0.052],
      [0.921, 0.147, 0.022],
      l.choice[0] === i ? mint : 0x244a63,
      0.006,
    )
    plate(
      screenBox,
      [0, y, 0.066],
      [0.873, 0.123],
      s.task.opts[i],
      l.choice[0] === i ? '#168e85' : '#244a63',
    )
    trigger(
      ctx,
      'device-' + i,
      s.task.opts[i],
      [px, y, pz + 0.069],
      b,
      k === 'hold' && i === 1 ? 'hold' : 'keypad',
    )
  }
  if (l.choice.length) trigger(ctx, 'commit', '确认设置', [px, 1.079, pz + 0.075])
  look([px, 1.474, 3.122], [px, 1.421, pz + 0.05], 49)
}
function driving(ctx, robot) {
  const { s, root: p, local: l, look } = ctx
  const at = l.vehicle || { x: 0, z: -1.315 }
  const docks = [
    [0, -1.47],
    [-1.65, 0.49],
    [0, 2.57],
    [1.65, 0.49],
  ]
  tube(robot, [-0.513, 1.13, -0.53], [0.513, 1.13, -0.53], 0.035, blue)
  if (l.walking) return
  // 顶视辅助镜头只在推车时启用。移除天花板遮挡，保留真实车体与床的碰撞。
  for (const c of p.children) if (c.position.y > 3.43) c.visible = false
  look([0, 8.21, 0.887], [0, 0, 0.84], 54)
  const bands = []
  for (const [i, [x, z]] of docks.entries()) {
    const band = group(p, [x, 0.018, z])
    bands.push(band)
    for (const side of [-1, 1]) {
      box(band, [side * 0.666, 0, 0], [0.048, 0.012, 1.103], 0xf2c36d)
      box(band, [0, 0, side * 0.539], [1.354, 0.012, 0.048], 0xf2c36d)
    }
    plate(
      band,
      [i === 1 ? -0.99 : i === 3 ? 0.99 : 0, 0, i === 0 ? -0.8 : i === 2 ? 0.787 : 0],
      [0.9, 0.271],
      s.task.opts[i],
    ).rotation.x = -Math.PI / 2
  }
  const brake = ctx.part('brake', '制动　E', [0, 0.8, 0.5])
  ctx.drive = (x, z, dt) => {
    const speed = 1.77 * dt
    const valid = (a, b) =>
      Math.abs(a) <= 2.06 && b >= -2.11 && b <= 2.91 && (Math.abs(a) > 1.137 || b < -1.212 || b > 2.169)
    if (valid(at.x + x * speed, at.z)) at.x += x * speed
    if (valid(at.x, at.z + z * speed)) at.z += z * speed
    const near = docks.find(([a, b]) => Math.hypot(a - at.x, b - at.z) < 0.58)
    if (!x && !z && near) {
      const n = Math.min(1, dt * 7.6)
      at.x += (near[0] - at.x) * n
      at.z += (near[1] - at.z) * n
    }
    robot.position.set(at.x, 0, at.z)
    robot.rotation.y = at.z > 2.15 ? Math.PI : at.z < -1.22 ? 0 : at.x > 0 ? -Math.PI / 2 : Math.PI / 2
    if (x || z || (near && Math.hypot(near[0] - at.x, near[1] - at.z) > 0.008)) ctx.shadowMoved = true
    const id = docks.findIndex(([a, b]) => Math.hypot(a - at.x, b - at.z) < 0.58)
    l.parkSlot = id < 0 ? null : id
    bands.forEach((band, j) => {
      for (const b of band.children.slice(0, 4)) b.material = mat(id === j ? mint : 0xf2c36d)
    })
    const label = document.querySelector('#parkstate')
    const next = id < 0 ? '移动中 · 靠近泊位' : s.task.opts[id] + '　·　可制动'
    if (label && label.textContent !== next) label.textContent = next
    brake.el.classList.toggle('free', id < 0)
  }
}
export function theatre(ctx) {
  const { s, root: p, look, local: l } = ctx,
    k = s.task.kind
  theatreWalls(ctx)
  patient(ctx)
  const vehicle = robot(ctx)
  look([1.48, 1.784, 4.154], [0, 1.366, 0.143], 43)
  if (k === 'cart') stockroom(ctx)
  if (k === 'wire') connectors(ctx)
  if (['pose', 'region', 'side', 'motion', 'calibrate', 'hold'].includes(k)) devices(ctx)
  if (['drape', 'assembly'].includes(k)) tabletop(ctx)
  if (['dock', 'scope'].includes(k)) armWork(ctx)
  if (['mount', 'guard', 'exchange'].includes(k)) instruments(ctx)
  if (k === 'park') driving(ctx, vehicle)
  if (k === 'laser') {
    tube(vehicle, [-0.515, 1.13, -0.54], [0.515, 1.13, -0.54], 0.038, blue)
    look([1.65, 2.36, 4.61], [0, 1.187, 0.54], 54)
  }
  if (['single', 'multi'].includes(k)) {
    look([-1.116, 1.581, 2.411], [-2.001, 1.446, 0.071], 46)
    if (s.task.id === 'S05-03') {
      screen(p, [-1.29, 1.485, 0.391], 1.115, 0.65)
      ball(
        p,
        [-1.202, 1.51, 0.478],
        [0.298, 0.199, 0.018],
        mat(0x762936, { transparent: true, opacity: 0.84 }),
      )
    }
  }
}

function detailFrame(g,large,small,i){
 armRear(large,small,i)
 const alloy=0x9caeb8,pearl=0xe3ecf1,rail=0x3a505c,light=mat(mint,{emissive:0x75cab4})
 const dir=i<2?-1:1
 const ring=(x,y,z,r,th,col)=>tube(large,[x,y,z],[x,y,z+th],r,col)
 for(const s of [-1,1]){
  box(large,[.094*s,-.19,.015],[.013,.222,.085],alloy,.005)
  box(large,[.102*s,-.19,.023],[.008,.195,.036],rail,.003)
  tube(large,[s*.089,-.12,-.02],[s*.089,-.29,-.02],.021,pearl)
  box(small,[s*.072,-.302,-.009],[.019,.347,.077],alloy,.006)
  tube(small,[s*.08,-.173,.036],[s*.08,-.475,.036],.011,rail)
  tube(small,[s*.072,-.167,-.024],[s*.072,-.444,-.024],.016,white)
 }
 tube(large,[0,-.025,0],[0,-.059,0],.128,rail)
 tube(large,[0,-.061,0],[0,-.072,0],.125,light)
 for(let k=0;k<6;k++){
   box(large,[0,-.086-k*.009,.097],[.065,.004,.008],rail,.001)
   box(small,[0,-.313-k*.011,.121],[.064,.005,.007],metal,.001)
 }
 const y=-.369
 ring(0,y,.112,.123,.044,rail);ring(0,y,.156,.113,.008,alloy)
 ring(0,y,.164,.103,.008,pearl);ring(0,y,.171,.086,.012,navy)
 ring(0,y,.183,.075,.004,light);ring(0,y,.187,.064,.009,alloy)
 ring(0,y,.196,.052,.003,pearl);ring(0,y,.201,.023,.002,metal)
 for(let k=0;k<8;k++){
    let x=.095*Math.cos(k*Math.PI/4),h=y+.095*Math.sin(k*Math.PI/4)
    ring(x,h,.17,.006,.005,rail)
 }
 for(let k=0;k<2;k++){
   const x=(.096+k*.025)*dir
   curve(large,[[x*.6,-.009,-.052],[x,-.065,-.109],[x*1.21,-.191,-.102],[x,-.284,-.058],[x*.57,-.32,-.038]],.011,k?rail:metal)
   curve(small,[[x*.5,-.014,.04],[x*1.12,-.168,-.11],[x,-.316,-.106],[x*.85,-.457,-.061]],.012,k?rail:pearl)
 }
 for(let k=0;k<3;k++){
    tube(small,[0,-.465-k*.016,0],[0,-.475-k*.016,0],.092,rail)
 }
 box(small,[0,-.508,.079],[.132,.102,.046],pearl,.014)
 box(small,[0,-.508,.103],[.093,.08,.016],rail,.007)
 for(const s of [-1,1])box(small,[s*.029,-.508,.117],[.018,.057,.023],light,.005)
 tube(small,[0,-.562,0],[0,-.588,0],.076,alloy)
 tube(small,[0,-.59,0],[0,-.604,0],.063,rail)
}
function deck(head,g){
 for(let s of [-1,1]){
   box(head,[s*.63,2.521,.216],[.73,.058,.042],0x53717f,.012)
   box(head,[s*.63,2.521,.24],[.684,.016,.008],mint)
   tube(head,[s*.442,2.427,0],[s*.442,2.455,0],.159,metal)
   tube(head,[s*.892,2.426,0],[s*.892,2.46,0],.149,metal)
   box(g,[s*.246,1.48,.163],[.082,1.704,.285],white,.031)
   tube(g,[s*.22,.55,.284],[s*.22,2.29,.284],.034,metal)
   box(g,[s*.217,.529,.328],[.228,.113,.074],metal,.017)
   for(let i=0;i<9;i++)box(g,[s*.324,.38-i*.013,.397],[.222,.006,.036],navy)
   curve(g,[[s*.23,1.764,-.22],[s*.36,1.63,-.38],[s*.381,.973,-.4],[s*.29,.521,-.33]],.021,navy)
 }
 for(let i=0;i<4;i++)tube(head,[0,2.44+i*.051,0],[0,2.45+i*.051,0],.376,i===2?mint:metal)
 for(let i=-2;i<=2;i++)box(head,[i*.034,2.566,.371],[.013,.093,.009],navy,.004)
 tube(head,[0,2.329,0],[0,2.341,0],.22,metal)
}
function gear(g){
 for(let i=0;i<4;i++){
   let h=.361+.26*i
   for(const s of [-1,1]){
    for(let j=0;j<7;j++)box(g,[s*.398,h-.061+.018*j,.137],[.01,.008,.135],navy)
    const x=.207+s*.056
    tube(g,[x,h,.405],[x,h,.418],.032,navy)
    tube(g,[x,h,.419],[x,h,.423],.024,white)
    box(g,[x-.009,h+.011,.425],[.005,.018,.004],blue)
    box(g,[x,h-.065,.38],[.036,.009,.009],mint)
   }
   if(i!==2){
     plate(g,[-.223,h,.393],[.14,.075],['SYS','SIM','VID','AUX'][i],'#102733','#76ebe0')
     for(let j=0;j<8;j++)box(g,[-.12+.024*j,h,.398],[.013,.009+((i+j*5)%7)*.011,.006],j<5?mint:0x7b9db2)
   }
 }
 for(const s of [-1,1]){
   tube(g,[s*.367,.179,.29],[s*.367,1.339,.29],.017,metal)
   tube(g,[s*.37,.169,-.293],[s*.37,1.34,-.293],.024,white)
   curve(g,[[s*.257,1.598,-.028],[s*.185,1.517,-.102],[s*.044,1.422,-.122],[s*.06,1.32,-.138]],.012,navy)
 }
}
function frameBed(g){
 tableHardware(g)
 for(const s of [-1,1]){
   for(let k=-1;k<=1;k++){
     const f=group(g,[s*.486,.771,k*.69])
     box(f,[0,0,0],[.049,.173,.163],0xdbe8ed,.017)
     tube(f,[0,0,0],[s*.05,0,0],.048,navy)
     tube(f,[s*.051,0,0],[s*.06,0,0],.039,metal)
     tube(f,[s*.061,0,0],[s*.066,0,0],.016,blue)
   }
   tube(g,[.454*s,.68,-1.11],[.454*s,.68,1.11],.022,metal)
   for(const z of [-.775,.775]){
     box(g,[s*.306,.146,z],[.244,.11,.156],0x8a9eae,.029)
     tube(g,[s*.268,.087,z],[s*.358,.087,z],.077,navy)
     tube(g,[s*.353,.087,z],[s*.369,.087,z],.052,metal)
   }
 }
 for(let i=0;i<7;i++)box(g,[0,.496+i*.038,0],[.504,.025,.594],0x293a48,.011)
 for(const s of [-1,1]){
   box(g,[s*.388,.142,0],[.057,.131,1.244],0x788b9a,.011)
   for(let i=-1;i<=1;i++){
      const k=group(g,[s*.392,.756,i*.746])
      tube(k,[0,0,-.19],[0,0,.192],.021,0x5f7488)
      for(const r of [-1,1])tube(k,[0,0,r*.159],[0,0,r*.207],.027,metal)
   }
 }
 curve(g,[[.42,.739,-.59],[.44,.558,-.613],[.46,.53,-.472],[.45,.683,-.435]],.008,ink)
}
function patientSculpt(body,legs){
 const gown=0x58abb5,ice=0xc6e5e8
 const head=group(body,[0,.06,-.787]);head.rotation.x=-Math.PI*.5;portrait(head,true)
 tube(body,[0,.045,-.695],[0,.042,-.528],.064,0xe1b190)
 const torso=group(body,[0,.016,0]);torso.rotation.x=-Math.PI*.5
 shell(torso,[[-.248,.164,.108],[-.172,.201,.125],[-.101,.218,.128],[.017,.204,.136],[.136,.178,.118],[.238,.19,.126],[.33,.194,.144],[.412,.209,.144],[.49,.214,.138],[.548,.206,.123],[.59,.173,.105],[.607,.094,.079]],gown,.051,40)
 curve(body,[[-.1,.121,-.591],[0,.157,-.491],[.1,.12,-.591]],.01,ice)
 for(const side of [-1,1]){
   const arm=group(body,[side*.224,.017,-.50]);arm.rotation.x=-Math.PI*.5;arm.rotation.z=side*.089
   shell(arm,[[-.589,.039,.046],[-.528,.049,.051],[-.442,.057,.064],[-.369,.068,.064],[-.274,.067,.067],[-.163,.074,.077],[-.079,.08,.083],[0,.075,.08],[.047,.052,.053]],gown,.067)
   patientHand(arm,side)
   const hip=group(body,[side*.112,.004,.164])
   const thigh=group(hip);thigh.rotation.x=-Math.PI*.5
   shell(thigh,[[-.456,.083,.094],[-.402,.09,.098],[-.36,.083,.088],[-.242,.093,.107],[-.15,.099,.118],[-.06,.107,.123],[.014,.109,.125],[.08,.086,.109]],gown,.061)
   const knee=group(hip,[0,0,.413]),shin=group(knee)
   shin.rotation.x=-Math.PI*.5
   shell(shin,[[-.414,.054,.061],[-.364,.056,.062],[-.311,.053,.062],[-.259,.067,.076],[-.148,.083,.092],[-.094,.075,.088],[0,.08,.086],[.044,.064,.079]],gown,.065)
   shell(knee,[[-.064,.049,.065,0,.407],[-.042,.058,.075,0,.411],[.025,.063,.081,0,.422],[.077,.061,.06,0,.445],[.129,.058,.044,0,.458],[.159,.051,.04,0,.46],[.183,.02,.02,0,.46]],ice,.034)
   legs.push({hip,knee,side})
 }
}
// A central plenum and two independent counterbalanced light heads.
// All added geometry is static and shares the normal colour batches.
const snow = 0xe1e9ef, enamel = 0xbecdda, zinc = 0x879aaa, graphite = 0x34485b, seam = 0x526776
const channel = mat(0xf1f8ff,{emissive:0xffffff})
const ledLens = mat(0xfff9e9,{emissive:0xfff0e3})
const tau = Math.PI*2
function link(g,start,end,w,h,color,r=.009) {
  const a=v(start), b=v(end), d=b.clone().sub(a)
  const obj=box(g,a.lerp(b,.5).toArray(),[w,h,d.length()],color,r)
  obj.quaternion.setFromUnitVectors(new T.Vector3(0,0,1),d.normalize())
  return obj
}
function laminarCeiling(p) {
  const g=group(p,[0,3.48,.55])
  box(g,[0,.067,0],[3.95,.123,3.94],0xafc0cd,.017)
  box(g,[0,.008,0],[3.87,.018,3.87],0x697f90)
  const perforation=canvasMap(256,256,(c)=>{
    c.fillStyle='#748998'; c.fillRect(0,0,256,256)
    for(let x=0;x<256;x+=4)for(let y=0;y<256;y+=4){
      c.fillStyle='#495c6d';c.fillRect(x,y,2,2)
      c.fillStyle='#8ca1b2';c.fillRect(x,y+2,2,1)
    }
  })
  const mesh = new T.MeshStandardMaterial({map:perforation})
  for(let x=-1;x<=1;x++)for(let z=-1;z<=1;z++){
    box(g,[x*.977,-.014,z*.977],[.964,.04,.964],enamel)
    box(g,[x*.977,-.036,z*.977],[.927,.008,.927],mesh)
    for(const s of [-1,1])box(g,[x*.977+s*.468,-.036,z*.977],[.006,.008,.914],seam)
  }
  for(let j=0;j<4;j++){
    const border=group(g)
    border.rotation.y=j*tau/4
    for(let i=-1;i<=1;i++) {
      const cell=group(border,[i*.977,0,1.697])
      box(cell,[0,-.003,0],[.968,.053,.426],0xb5c7d2,.009)
      box(cell,[0,-.027,0],[.924,.025,.389],0xe4edf4)
      for(let k=-2;k<=2;k++)box(cell,[0,-.043,k*.073],[.91,.013,.059],channel)
    }
    box(border,[1.697,-.017,1.697],[.428,.042,.428],enamel,.013)
    box(border,[1.697,-.034,1.697],[.276,.024,.276],mesh)
  }
  for(const obj of g.children)obj.userData.split='airCanopy'
  tube(g,[0,-.085,0],[0,-.036,0],.224,snow,.257)
  tube(g,[0,-.307,0],[0,-.078,0],.112,enamel)
  for(let i=0;i<3;i++){
    tube(g,[0,-.117-i*.098,0],[0,-.13-i*.098,0],.113,graphite)
    tube(g,[0,-.131-i*.098,0],[0,-.166-i*.098,0],.11,white)
  }
  for(const s of [-1,1]){
    const a=s>0?-.249:-.166, b=-.309
    const pivot=[s*.772,b,-.186]
    link(g,[0,a,0],[s*.772,a,-.186],.115,.077,snow,.016)
    tube(g,[pivot[0],b-.051,pivot[2]],[pivot[0],a+.052,pivot[2]],.077,enamel)
    tube(g,[pivot[0],b-.01,pivot[2]],[pivot[0],b+.007,pivot[2]],.079,graphite)
    for(const off of [-1,1]){
      const from=[pivot[0]+s*.021,b+.023*off,pivot[2]]
      const to=[s*1.63,-.215+.027*off,-.722]
      link(g,from,to,.072,.037,snow)
    }
    tube(g,[pivot[0]+s*.129,b-.021,-.264],[s*1.412,-.251,-.58],.019,zinc)
    tube(g,[s*1.63,-.375,-.722],[s*1.63,-.15,-.722],.054,enamel)
    tube(g,[s*1.63,-.244,-.722],[s*1.63,-.223,-.722],.057,seam)
    const hub=group(g,[s*1.63,-.881,-.722])
    const disc=group(hub)
    disc.rotation.order='YXZ'
    disc.rotation.x=-.75
    disc.rotation.z=-s*.19
    disc.rotation.y=-s*.152
    for(const side of [-1,1]){
      const edge=v([side*.427,0,0]).applyQuaternion(disc.quaternion)
      const foot=[edge.x,edge.y,edge.z]
      const corner=[foot[0],.39,foot[2]]
      link(hub,foot,corner,.039,.057,snow)
      link(hub,corner,[0,.508,0],.064,.046,snow)
      tube(disc,[side*.358,0,0],[side*.451,0,0],.057,enamel)
      tube(disc,[side*.452,0,0],[side*.462,0,0],.041,zinc)
      tube(disc,[side*.464,0,0],[side*.47,0,0],.023,graphite)
    }
    // Counterbalance wiring and articulated pivot covers.
    curve(g,[[s*.739,b,-.18],[s*.89,b-.074,-.327],[s*1.294,-.345,-.578],[s*1.621,-.235,-.721]],.009,seam)
    for(const side of [-1,1]){
      const edge=v([side*.427,0,0]).applyQuaternion(disc.quaternion)
      tube(hub,[edge.x,.357,edge.z],[edge.x,.415,edge.z],.042,zinc)
      tube(hub,[edge.x,.40,edge.z],[edge.x,.416,edge.z],.035,snow)
    }
    ledHead(disc)
  }
}
function ledHead(d) {
  const slice=(y1,y2,r,c,r2=r)=>tube(d,[0,y1,0],[0,y2,0],r,c,r2)
  slice(.025,.088,.367,snow,.294)
  slice(.087,.116,.294,enamel,.18)
  slice(.115,.125,.182,seam,.148)
  slice(-.015,.027,.377,graphite,.369)
  slice(-.039,-.014,.364,enamel,.377)
  slice(-.046,-.037,.35,zinc)
  slice(-.049,-.045,.333,0x728390)
  // Concave, open reflectors. No hidden cylinder caps behind each lamp.
  const optics=new T.CylinderGeometry(.027,.033,.014,12,1,true)
  const lens=new T.CircleGeometry(.024,12)
  const socket=new T.RingGeometry(.024,.032,12)
  const rim=new T.RingGeometry(.032,.033,12)
  function element(x,y,z,geo,finish,flat=true){
    const o=new T.Mesh(geo,mat(finish));o.position.set(x,y,z)
    if(flat)o.rotation.x=Math.PI*.5
    d.add(o)
    return o
  }
  
  for(const [r,n] of [[.286,26],[.215,20],[.147,14]]){
    for(let i=0;i<n;i++){
      const a=(i+(n===20?.5:0))*tau/n,x=Math.cos(a)*r,z=Math.sin(a)*r
      element(x,-.055,z,optics,zinc,false)
      element(x,-.0615,z,lens,(i%3===1)?channel:ledLens)
      element(x,-.062,z,socket,(i%3===1)?enamel:snow)
      element(x,-.062,z,rim,graphite)
    }
  }
  for(let i=0;i<24;i++){
    const a=tau*i/24
    box(d,[.338*Math.cos(a),-.048,.338*Math.sin(a)],[.006,.004,.01],graphite).rotation.y=-a
  }
  for(const s of [-1,1]){
    curve(d,[[-.31,.006,s*.193],[-.26,.003,s*.325],[-.075,0,s*.409],[.075,0,s*.409],[.26,.003,s*.325],[.31,.006,s*.193]],.014,graphite)
    curve(d,[[-.14,.001,s*.393],[0,0,s*.415],[.14,.001,s*.393]],.016,0x718695)
  }
  slice(-.068,-.047,.095,0xc0cfdb,.11)
  slice(-.092,-.068,.062,graphite,.087)
  slice(-.106,-.09,.053,0xe2e8e8)
  slice(-.216,-.103,.025,0x407c8b,.031)
  const trim=new T.RingGeometry(.329,.351,64)
  element(0,-.052,0,trim,graphite)
  slice(-.07,-.067,.099,0x86b3c2)
  for(let j=0;j<16;j++){
    const a=tau*j/16
    const cell=group(d,[.347*Math.cos(a),-.058,.347*Math.sin(a)])
    cell.rotation.y=-a
    box(cell,[0,0,0],[.012,.006,.041],j%4?enamel:blue)
  }
  slice(-.222,-.211,.033,enamel)
  for(let j=0;j<5;j++)slice(-.135-j*.014,-.131-j*.014,.029,0xc1cdd1)
}
function anesthesiaWorkstation(g) {
  workstationTrim(g)
  wheels(g,.316,.261)
  box(g,[0,.158,0],[.826,.102,.694],graphite,.023)
  box(g,[0,.51,-.015],[.703,.677,.567],seam,.025)
  for(let i=0;i<3;i++){
    const h=.318+i*.205
    box(g,[0,h,.281],[.674,.201,.063],snow,.013)
    curve(g,[[-.134,h+.039,.31],[-.11,h+.034,.351],[0,h+.028,.362],[.11,h+.034,.351],[.134,h+.039,.31]],.013,0x70879c)
  }
  box(g,[0,.876,0],[.823,.083,.753],0x6b869c,.024)
  box(g,[0,1.122,-.089],[.665,.431,.349],enamel,.025)
  for(const s of [-1,1]){
    tube(g,[s*.354,.204,-.221],[s*.354,1.379,-.221],.03,zinc)
    tube(g,[s*.354,.924,-.221],[s*.354,1.038,-.221],.033,graphite)
    box(g,[s*.36,.654,-.012],[.043,.441,.438],snow,.019)
    for(let j=0;j<10;j++)box(g,[s*.382,.488+j*.023,-.085],[.004,.008,.149],seam)
  }
  box(g,[0,1.364,-.062],[.786,.078,.486],zinc,.021)
  tube(g,[0,1.353,-.156],[0,1.746,-.156],.041,graphite)
  screen(g,[0,1.681,-.075],.748,.471,'vitals')
  box(g,[-.189,1.181,.104],[.228,.286,.09],graphite,.009)
  for(let i=0;i<3;i++){
    const x=-.258+i*.066
    tube(g,[x,1.063,.15],[x,1.301,.15],.018,0x9fcbd2)
    for(let j=0;j<11;j++)box(g,[x+.024,1.083+j*.018,.168],[j%5?.009:.02,.002,.002],white)
    tube(g,[x,1.139+i*.036,.149],[x,1.153+i*.036,.149],.021,0x234c66)
  }
  for(let i=0;i<2;i++){
    const x=.043+i*.177,c=i?0x546b98:0xdfb758
    box(g,[x,1.156,.135],[.154,.24,.158],snow,.011)
    tube(g,[x,1.256,.156],[x,1.312,.156],.057,c)
    box(g,[x,1.179,.218],[.137,.029,.012],c)
    tube(g,[x,1.111,.216],[x,1.111,.239],.029,zinc)
    tube(g,[x,1.111,.239],[x,1.111,.244],.023,graphite)
  }
  box(g,[0,.976,.171],[.629,.105,.159],zinc,.014)
  for(let i=0;i<5;i++){
    const x=-.25+.125*i
    tube(g,[x,.973,.238],[x,.973,.268],.032,graphite)
    tube(g,[x,.973,.269],[x,.973,.284],.026,i?white:mint)
    box(g,[x,.988,.285],[.004,.012,.003],navy)
  }
  tube(g,[-.294,1.208,-.037],[-.463,1.208,-.037],.023,zinc)
  tube(g,[-.432,.827,-.037],[-.432,1.194,-.037],.061,0xb8d5df)
  for(const y of [.838,1.164])tube(g,[-.432,y,-.037],[-.432,y+.035,-.037],.069,graphite)
  for(let j=0;j<2;j++){
    const x=.42+j*.063
    const hose=[[.31,1.138+j*.07,-.11],[x,1.138+j*.07,-.086],[x+.026,.998,.185],[x,.486,.228],[.408,.392,.198],[.34,.462,.111]]
    curve(g,hose,.019,j?0xd3dbdf:0x89b0c2)
    hoseRibs(g,hose)
  }
}
function prepStand(p,pos,yaw){
  const g=group(p,pos)
  g.rotation.y=yaw
  shadow(g,[0,.007,0],1.66,1.12)
  wheels(g,.513,.239)
  for(const x of [-.513,.513]){
    for(const z of [-.239,.239])tube(g,[x,.099,z],[x,.967,z],.015,0x89979e)
    curve(g,[[x,.882,-.239],[x,.982,-.216],[x,.998,0],[x,.982,.216],[x,.882,.239]],.014,zinc)
  }
  for(const y of [.242,.875]){
    box(g,[0,y,0],[1.052,.035,.498],0x8c9da6,.008)
    for(const s of [-1,1])box(g,[0,y+.004,s*.245],[1.05,.034,.012],0xbac4ce)
  }
  for(let i=-1;i<=1;i++){
    box(g,[i*.323,.334,0],[.301,.142,.391],i?0x789fb4:0x9cb7c1,.013)
    box(g,[i*.323,.399,0],[.31,.03,.393],enamel,.007)
    box(g,[i*.323,.341,.197],[.178,.047,.007],white)
  }
  for (let i=0;i<3;i++)box(g,[-.217,.919+i*.052,-.034],[.399,.053,.306],i===2?0xb6d7e5:0x8db5ca,.013)
  for (let i=0;i<6;i++){
    const x=.149+i%3*.108,z=-.079+Math.floor(i/3)*.134
    tube(g,[x,.893,z],[x,1.033,z],.047,enamel,.041)
    tube(g,[x,.936,z],[x,.989,z],.046,white)
    tube(g,[x,1.03,z],[x,1.064,z],.036,i<3?0x477ba1:0x2e8b9c)
  }
}
function pendant(p){
  const g=group(p,[3.76,0,-2.098])
  tube(g,[.328,3.448,-.481],[.328,3.59,-.481],.213,enamel)
  tube(g,[.328,3.152,-.481],[.328,3.463,-.481],.105,zinc)
  link(g,[.328,3.226,-.481],[-.659,3.226,-.339],.201,.109,snow,.026)
  tube(g,[-.659,2.989,-.339],[-.659,3.298,-.339],.128,enamel)
  link(g,[-.659,3.061,-.339],[0,3.061,0],.167,.137,snow,.018)
  tube(g,[0,2.553,0],[0,3.142,0],.094,zinc)
  box(g,[0,2.389,0],[.581,.459,.304],snow,.039)
  box(g,[0,2.385,.151],[.539,.336,.025],graphite,.011)
  for(let j=0;j<4;j++){
    const x=(j-1.5)*.124
    box(g,[x,2.443,.169],[.101,.135,.014],enamel,.008)
    tube(g,[x,2.446,.171],[x,2.446,.19],.035,[0x49a0a8,0xc49a4b,0x83aa96,0x8393ae][j])
    tube(g,[x,2.446,.192],[x,2.446,.206],.021,ink)
    box(g,[x,2.294,.168],[.081,.044,.018],snow)
    for(let i of [-1,1])box(g,[x+i*.015,2.294,.179],[.005,.017,.008],graphite)
  }
  for(let i=0;i<2;i++)curve(g,[[.178,2.323,-.117],[.347+i*.022,2.037,-.124],[.336+i*.041,1.538,-.124],[.275,1.29,-.079]],.013,i?zinc:graphite)
}
function roomFixtures(p){
  model(p,'PUMP',[-1.392,0,-1.943],1.04)
  model(p,'PUMP',[2.92,0,-2.081],1)
  box(p,[1.98,1.285,-3.592],[1.27,.166,.154],zinc)
  model(p,'DIN',[1.98,1.285,-3.507],.85)
  const matField = imageMat('floor',3).clone()
  matField.color.setHex(0x92afc8)
  box(p,[0,-.0016,.159],[2.2,.008,4.15],matField)
  for(let side of [-1,1]){
    box(p,[side*1.065,.003,.159],[.018,.001,4.088],0x728e9a)
    box(p,[0,.003,side*2.04+.159],[2.11,.001,.018],0x728e9a)
    for(const end of [-1,1]){
      box(p,[side*.96,.0038,end*2.04+.159],[.227,.001,.026],0xcadfdf)
      box(p,[side*1.06,.0038,end*1.942+.159],[.026,.001,.201],0xcadfdf)
    }
  }
  prepStand(p,[-3.81,0,-2.767],.075)
  prepStand(p,[4.41,0,3.54],-Math.PI/2)
  pendant(p)
  cabinet(p,3.80,1.83)
  box(p,[-3.81,1.876,-3.614],[1.34,.906,.098],graphite)
  box(p,[-3.81,1.876,-3.543],[1.623,1.021,.137],0x162435,.016)
  box(p,[-3.81,1.876,-3.47],[1.553,.967,.012],0x101b25)
  screen(p,[-3.81,1.876,-3.462],1.548,.937,"room")
  box(p,[-3.106,1.389,-3.468],[.022,.006,.004],led)
  for(const s of [-1,1]){
    const side=group(p,[s*4.871,0,1.316])
    side.rotation.y=-s*Math.PI/2
    box(side,[-.26,1.993,-.074],[.787,.408,.212],graphite)
    box(side,[-.26,1.194,-.079],[1.709,.215,.146],zinc)
    model(side,'DIN',[-.26,1.194,.008],1.14)
    for(const x of [-2.758,2.731]){
      box(side,[x,.398,-.087],[1.164,.45,.151],zinc)
      box(side,[x,.398,0],[1.184,.467,.057],enamel,.014)
      box(side,[x,.398,.028],[1.113,.409,.023],seam)
      for(let i=0;i<12;i++)box(side,[x,.229+i*.031,.045],[1.091,.018,.028],0xa3b2bc).rotation.x=.37
    }
    if(s===1)screen(side,[-.259,1.993,.042],1.46,.812,'vitals')
    else screen(side,[-.259,1.993,.042],1.46,.812,'video')
  }
}
function robotFinishing(head,g){
  towerTrim(g)
  for(const s of [-1,1]){
    box(g,[s*.466,.252,.374],[.247,.264,.38],0xc9d3dc,.051)
    box(g,[s*.466,.185,.393],[.254,.137,.39],0x465361,.036)
    box(g,[s*.465,.119,.394],[.227,.058,.351],0x2c3541,.02)
    box(g,[s*.395,.379,.344],[.056,.029,.114],snow,.011)
    box(g,[s*.166,.533,.044],[.307,.032,.596],graphite,.012)
    box(g,[s*.253,1.374,-.027],[.047,1.529,.263],0xd5e0ea,.012)
    for(let i=0;i<9;i++)box(g,[s*.276,1.977+i*.014,-.054],[.006,.007,.126],seam)
    for(let i=0;i<3;i++)box(head,[s*(.475+i*.24),2.546,0],[.012,.206,.477],0x8397a4,.005)
    for(let i=0;i<3;i++){
      box(head,[s*.692,2.572+i*.021,.237],[.276,.005,.003],0x758994)
    }
    for(let h of [2.433,2.519,2.62])tube(head,[s*.414,h,.237],[s*.414,h,.245],.008,zinc)
  }
  box(g,[.334,1.411,.204],[.219,.108,.248],0x768899,.015)
}

export {theatreWalls, patient, robot, platform}

