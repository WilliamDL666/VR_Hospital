"""Middle and drive modules. Dimensions in mm. Executed after scopes9 helpers.
The socket outlines, button locations and wheel families are visual studies of
P24, P25, P38 and P42. No model numbers or identification answers are printed.
"""
from mathutils.geometry import tessellate_polygon as _dr_tris


def _dr_round(u, v, w, h, r, n=4):
    r=min(r,w/2-.0001,h/2-.0001)
    return [(u+du*(w/2-r)+r*cos((j+i/n)*pi/2),
             v+dv*(h/2-r)+r*sin((j+i/n)*pi/2))
            for j,(du,dv) in enumerate(((1,1),(-1,1),(-1,-1),(1,-1)))
            for i in range(n+1)]


def _dr_circle(u,v,r,n=20):
    return [(u+r*cos(2*pi*i/n),v+r*sin(2*pi*i/n)) for i in range(n)]


def _dr_ccw(pts):
    return pts if sum(x*v-y*u for (x,y),(u,v) in zip(pts,pts[1:]+pts[:1]))>0 else pts[::-1]


def _dr_panel(name, outline, voids, a, b, material, axis=0, bevel=.07):
    # Two triangulated faces connected by full-depth walls inside every bore.
    # X = front/back chassis plates; -Y = service panel; Z = release buttons.
    rings=[_dr_ccw(outline)]+[_dr_ccw(h)[::-1] for h in voids]
    uv=[(u,v) for ring in rings for u,v in ring]
    n=len(uv)
    vs=[((x,u,v),(u,-x,v),(u,v,x))[axis] for x in (a,b) for u,v in uv]
    fs=[]
    for i,j,k in _dr_tris([[Vector(p) for p in ring] for ring in rings]):
        u,v=uv[i];s,t=uv[j];p,q=uv[k]
        if (s-u)*(q-v)-(p-u)*(t-v)<0:j,k=k,j
        fs.extend(((k,j,i),(i+n,j+n,k+n)))
    base_i=0
    for ring in rings:
        for t in range(len(ring)):
            i=base_i+t;j=base_i+(t+1)%len(ring)
            fs.append((i,j,n+j,n+i))
        base_i+=len(ring)
    ob=mesh(name,vs,fs,material,False,bevel)
    if bevel:
        ob.modifiers[0].segments=1
        ob.modifiers[0].angle_limit=.79
    return ob


def _dr_loft(name,rings,c,axis=0):
    # Sampled rolled shoulders preserve the mould radii in the game mesh too.
    n=len(rings[0][1]); vs=[]; fs=[]
    for j,(x,loop) in enumerate(rings):
        vs.extend(((x,u,v) if axis==0 else (u,v,x)) for u,v in loop)
        if j:
            for i in range(n):
                a=(j-1)*n+i;b=(j-1)*n+(i+1)%n
                fs.append((a,b,b+n,a+n))
    fs.extend((tuple(reversed(range(n))),tuple(range(len(vs)-n,len(vs)))))
    return mesh(name,vs,fs,c)


def _dr_mark(x,a,r,points,c):
    # Narrow laser transfers mapped around the barrel instead of floating labels.
    pts=_dr_ccw(points)
    verts=[(x+u,d*cos(a+v/r),d*sin(a+v/r)) for d in (r,r-.065) for u,v in pts]
    n=len(pts)
    fs=[tuple(reversed(range(n))),tuple(range(n,2*n))]
    fs.extend((j,(j+1)%n,(j+1)%n+n,j+n) for j in range(n))
    mesh('Barrel etching',verts,fs,c,False)


def _dr_shaft(k):
    # Match both planes exactly. The sheath has a physical wall at either end.
    lathe('Insulated torque shaft',[
        (-242.10,3.34),(-242.10,3.89),(-242.06,3.97),(-241.94,4.03),
        (216.88,4.03),(216.98,4.00),(217.00,3.93),(217.00,3.34)],ebony,n=56)
    lathe('Drive liner',[(-242.10,2.86),(-242.10,3.34),(217,3.34),(217,2.86)],gun,n=36)
    if k==1:
        band('Copper insulation sleeve',-241.75,-223.25,4.17,copper,.18,52,4.02)
        for x in (-241.80,-223.32):
            band('Pressed sleeve seam',x,x+.24,4.18,gun,.08,44,4.01)
        for a in (-pi/2,pi/2):
            # P41-03 shows an outline warning triangle and a small outlined symbol.
            for p,q in (((-2.35,-1.56),(2.35,-1.56)),((2.35,-1.56),(0,1.82)),
                        ((0,1.82),(-2.35,-1.56))):
                for i in range(8):
                    u,v=p[0]+(q[0]-p[0])*i/8,p[1]+(q[1]-p[1])*i/8
                    du,dv=(q[0]-p[0])/8,(q[1]-p[1])/8
                    _dr_mark(-228.3,a,4.20,[(u,v),(u+du,v+dv),
                             (u+du-dv*.32,v+dv+du*.32),(u-dv*.32,v+du*.32)],ebony)
            for u,v,w,h in ((-.13,-.54,.26,1.25),(-.13,-1.1,.26,.26),(-8,-1.04,3,.18),
                            (-8,.86,3,.18),(-8,-1.04,.16,2.08),(-5.15,-1.04,.16,2.08)):
                for j in range(5):
                    lo=v+j*h/5;hi=lo+h/5
                    _dr_mark(-228.3,a,4.20,[(u,lo),(u+w,lo),(u+w,hi),(u,hi)],gun)
    for x in (-215.1,199.45,201.05):
        lathe('Flush witness ring',[(x,4.02),(x,4.046),(x+.24,4.046),(x+.24,4.02)],grip,n=48)
    for a in (-pi/2,pi/2):
        for j in range(11):
            u=1.38 if j%5==0 else .68
            for t in range(3):
                v=u*(t/3-.5)
                _dr_mark(181.3+1.42*j,a,4.065,[(0,v),(.16,v),(.16,v+u/3),(0,v+u/3)],dark)


def _dr_clutch(i,y,z,k):
    # Fully modelled female driving dogs, centre bore, stepped hub and detents.
    pos=(0,y,z)
    dark_disk=k==7 and i==3
    face=gun if dark_disk else grey
    teeth=i>2 and not dark_disk
    lathe('Drive socket race',[(219.88,7.79),(219.88,8.36),(220.03,8.53),
          (221.82,8.53),(221.82,7.79)],shadow,pos,n=32)
    lathe('Sunk pilot bearing',[(219.5,1.11),(219.5,1.65),(220.05,1.65),
          (221.8,1.55),(221.8,1.11)],dark,pos,n=20)
    if teeth:
        rim=[(y+r*cos(a),z+r*sin(a))
            for j in range(36) for h,r in ((.06,7.87),(.22,8.28),(.72,8.28),(.86,7.87))
            for a in [(j+h)*pi/18]]
        _dr_panel('Fine crown teeth',rim,[_dr_circle(y,z,7.48,32)],
                  218.73,220.68,face,bevel=.04)
    theta=(.86,-.72,0,.15,.67)[i]+(pi/2 if i==2 else 0)
    voids=[_dr_circle(y,z,1.36 if i<2 else 1.10,20)]
    for s in (-1,1):
        corners=_dr_round(s*(4.07 if dark_disk else 6.00),0,2.35,2.67,.41,3)
        voids.append([(y+u*cos(theta)-v*sin(theta),z+u*sin(theta)+v*cos(theta)) for u,v in corners])
    if i>=2 and not dark_disk:
        for j in range(6):
            a=j*pi/3+theta
            voids.append([(y+r*cos(a+t),z+r*sin(a+t)) for r,t in
                          ((1.72,-.11),(4.46,-.43),(4.46,-.22),(4.46,.22),(4.46,.43),(1.72,.11))])
    _dr_panel('Keyed drive disk',_dr_circle(y,z,7.69 if teeth else 8.03,40),voids,
              218.48,220.37,face,bevel=.12)
    # The visible pocket floors remain behind the detents.
    if i>=2 and not dark_disk:
        lathe('Hub web',[(218.91,1.17),(218.91,4.67),(220.53,4.67),(220.53,1.17)],grey,pos,n=28)
    if i<2 or dark_disk:
        lathe('Pilot socket shoulder',[(218.0,1.38),(218.0,1.9),(218.10,2.09),
              (218.38,2.15),(218.51,2.53),(218.51,1.36)],face,pos,n=24)
    lathe('Clutch carrier',[(220.24,1.35),(220.24,7.8),(221.69,7.8),(221.69,1.35)],
          gun if dark_disk else grip,pos,n=28)


def _dr_face(k):
    wheels=[(13,-10),(13,10),(29,0),(45,-10),(45,10)]
    holes=[_dr_circle(y,z,8.62,32) for y,z in wheels]
    holes.append(_dr_circle(0,0,6.16,28))
    holes.append(_dr_round(-11.4,0,2.87,6.36,.24,2))
    for s in (-1,1):
        holes.extend((_dr_round(29,17.04*s,11.7,5.54,.76),
                      _dr_round(5.43,18.57*s,4.59,2.36,.35),
                      _dr_circle(52.74,18.01*s,1.39,14),
                      _dr_circle(23.1,9.89*s,.97,12),
                      _dr_circle(1.92,10.21*s,1.32,14)))
        for j in range(3):
            holes.append(_dr_circle(-11.5+j*2.33,(7.38+j%2*2.68)*s,.64,10))
    _dr_panel('Moulded graphite coupling plate',_dr_round(21,0,70.44,42.65,3.73,6),holes,
              221.51,228.71,grip,bevel=.18)
    _dr_panel('Perimeter seal',_dr_round(21,0,69.42,41.94,3.48),[],228.64,229.48,ebony,bevel=.07)
    _dr_panel('Coupling backing',_dr_round(21,0,69.35,41.47,3.41),[],226.86,228.02,shadow,bevel=0)
    for s in (-1,1):
        block('Slide latch guide',(225.38,29,s*17.04),(2.64,11.36,5.51),shadow,.45)
        block('Slide latch',(223.69,29,s*17.04),(1.59,8.39,2.31),ebony,.4)
        for y in (4.33,6.50):pin('Spring contact',(225.12,y,18.57*s),(-1,0,0),2.73,.55,gold,n=10)
    lathe('Shaft seating collar',[(217,2.9),(217,4.21),(217.15,4.77),(217.38,4.91),
          (218.77,4.91),(219.58,5.45),(220.09,5.59),(220.42,5.87),
          (224.6,5.87),(224.6,2.9)],ebony,n=48)
    band('Thrust ring',218.58,219.02,5.08,dark,.13,36,4.82)
    for i,(y,z) in enumerate(wheels):_dr_clutch(i,y,z,k)


def _dr_pushpad(s):
    for name,c,profile in (
        ('Button bezel',grey,[(21.32,21.46,16.63,2.65),(21.67,21.24,16.4,2.5),(21.89,20.61,15.82,2.34)]),
        ('Button gasket',shadow,[(21.53,20.07,15.56,2.42),(21.95,19.98,15.34,2.28)]),
        ('Concave thumb release',grip,[(21.77,19.2,14.56,2.1),(22.24,19.12,14.42,2.0),
             (22.54,18.72,14.0,1.9),(22.72,17.67,13.05,1.62),(22.69,15.66,11.05,1.56),
             (22.32,10,7,1.43),(22.12,5,3.9,1.28)])):
        rings=[(s*z,_dr_round(244.32,30.4,w,h,r,5)) for z,w,h,r in profile]
        _dr_loft(name,rings if s>0 else rings[::-1],c,2)
    p=(229.26,14.8,0)
    band('Fastener insert',21.01,21.64,2.82,grip,.14,24,1.42,p,(0,0,s))
    band('Lock washer',21.31,21.73,1.69,ebony,.14,24,.72,p,(0,0,s))
    # Slotted head split into two semicircular lands with a recessed floor.
    for u in (-1,1):
        edge=[(p[0]+1.24*cos(a),p[1]+u*1.24*sin(a)) for j in range(15) for a in [.138+j*(pi-.276)/14]]
        a,b=sorted((s*21.42,s*21.86))
        _dr_panel('Captive screw land',edge,[],a,b,satin,2,.11)


def _dr_rear(k):
    # The long arch is a separate recessed insert, not a printed rectangle.
    arch=[(11+15.26*cos(pi/2+j*pi/24),15.26*sin(pi/2+j*pi/24)) for j in range(25)]
    arch+=[(48.3,-13.08),(49.8,-12.7),(50.87,-11.41),(51.24,-9.7),(51.24,9.7),
           (50.87,11.41),(49.8,12.7),(48.3,13.08)]
    keyed=k in (1,2,3,7); three=k in (2,3)
    hole=[]
    if keyed:
        if three:
            outline=[(-6.13,-4.66),(-5.71,-6.56),(-4.59,-7.76),(-2.79,-8.15),
                     (2.79,-8.15),(4.59,-7.76),(5.71,-6.56),(6.13,-4.66),
                     (4.63,-.40),(4.63,5.61),(4.13,6.74),(3.28,7.46),
                     (-3.28,7.46),(-4.13,6.74),(-4.63,5.61),(-4.63,-.40)]
        else:
            outline=[(-3.72,-5.0),(-3.07,-6.98),(-1.89,-8.19),(0,-8.75),(1.89,-8.19),
                     (3.07,-6.98),(3.72,-5.0),(4.84,-2.65),(4.84,6.21),(4.45,7.32),
                     (3.38,7.82),(-3.38,7.82),(-4.45,7.32),(-4.84,6.21),(-4.84,-2.65)]
        hole=[[(38.42+y,z) for y,z in outline]]
    _dr_panel('Rolled moulding around rear insert',_dr_round(22.39,0,61.42,38.97,5.08,7),
              [arch,_dr_circle(-5.37,9.12,1.55,20)],275.32,279.28,iv,bevel=.55)
    _dr_panel('Rear socket floor',arch,[],274.78,275.79,shadow,bevel=.17)
    _dr_panel('Arched end cap',arch,hole,275.63,279.40,grip,bevel=.27)
    if keyed:
        for y,z in ([(-2.55,-4.46),(2.55,-4.46),(0,4.52)] if three else [(0,-4.68),(0,4.52)]):
            p=(275.69,38.42+y,z)
            pin('Contact insulator',p,(1,0,0),1.27,1.61,ebony,.13,16,.84)
            pin('Recessed pole',p,(1,0,0),2.97,.81,gold,.25,16)
    # Small dark access hole at the opposite end of the arch.
    pin('Access collar',(275.4,-5.37,9.12),(1,0,0),3.71,1.55,grey,.18,20,1.14)
    pin('Access well',(276.34,-5.37,9.12),(1,0,0),.73,1.20,shadow,.12,16)


def _dr_body(k):
    params=[(229,-12.06,55.4,20.89,3.69),(229.42,-12.38,55.78,21.32,3.72),
            (230.22,-12.47,56,21.50,4.14),(262.05,-12.47,56,21.50,4.41),
            (266.1,-12.43,55.88,21.37,4.63),(270.1,-11.9,55.45,21.15,4.78),
            (272.4,-10.34,54.8,20.56,4.84),(274.08,-9.27,53.96,19.96,4.9),
            (275.44,-8.41,53.19,19.52,5.12)]
    _dr_loft('Lacquered drive enclosure',[(x,_dr_round((a+b)/2,0,b-a,2*r,c,7))
             for x,a,b,r,c in params],iv)
    # Two deep bores and a longitudinal trough are visible on the narrow side.
    service=_dr_round(248.82,0,39.48,36.67,2.19,6)
    service=[pt for pt in service if pt[0]>229.12 or abs(pt[1])>6]
    index=next(i for i in range(len(service)-1) if service[i][0]<229.35 and
               service[i][1]>6 and service[i+1][1]<-6)
    service[index+1:index+1]=[(229.08,6),(250.42,6),(251.64,5.34),(252.34,4.02),
                               (252.34,-4.02),(251.64,-5.34),(250.42,-6),(229.08,-6)]
    socket=_dr_round(260.36,0,10.21,16.86,5.05,6)
    _dr_panel('Service face',service,[socket],11.61,13.47,iv,1,.31)
    _dr_panel('Twin port bezel',socket,[_dr_circle(260.36,u,2.19) for u in (-3.36,3.36)],
              12.08,13.23,grip,1,.14)
    for z in (-3.36,3.36):
        pin('Service blind well',(260.36,-12.38,z),(0,-1,0),.25,2.29,shadow,n=16)
    _dr_panel('Shaft service recess',_dr_round(240.41,0,23.86,11.86,1.62),[],
              12.29,12.69,ebony,1,.14)
    for s in (-1,1):_dr_pushpad(s)
    # Blank designation field protects the identification exercise.
    decal('8 mm',(243,-3.31,21.505),3.34,grip)
    decal('MD',(246.78,45.73,21.505),2.87,grip)
    _dr_panel('Etched regulatory frame',_dr_round(246.78,45.67,6.76,3.62,.22,2),
              [_dr_round(246.78,45.67,6.47,3.31,.15,2)],21.494,21.54,grip,2,0)
    _dr_rear(k)


for _dr_k in range(1,9):
    trio(_dr_k,1)
    _dr_shaft(_dr_k)
    trio(_dr_k,2)
    _dr_body(_dr_k)
    _dr_face(_dr_k)
