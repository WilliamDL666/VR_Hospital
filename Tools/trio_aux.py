"""Accessories for the three-part inspection viewer.

Run in the scopes9 namespace with trio(number, part) supplied by the exporter.
Coordinates are millimetres in the original specimen frame. Photo references
are slide numbers from the supplied small equipment deck. Unseen interiors
and marking sizes are illustrative, not manufacturing specifications.
"""

def aux_lens_mark(text, p, size, c, side=1):
    """Lettering on a plane perpendicular to the long axis."""
    ob=decal(text,p,size,c)
    ob.rotation_euler=Euler((0,side*pi/2,0))
    return ob

def aux_screw(p, normal, r, finish=satin, slot=True):
    v=Vector(normal).normalized()
    t=Vector((0,0,1)).rotation_difference(v)
    pin('Drilled seat',p,v,.21*r,r,shadow,.06*r,24,.63*r)
    pin('Flush screw',p,v,.27*r,.79*r,finish,.12*r,24)
    if slot:
        ob=block('Drive slot',(0,0,0),(r*1.28,r*.17,r*.075),shadow,r*.025)
        ob.rotation_euler=t.to_euler()
        ob.location=(Vector(p)+v*r*.274)*.001
    else:
        pin('Driver socket',Vector(p)+v*.254*r,v,.03*r,.38*r,shadow,.008*r,6)

def aux_cross_section(name, rings, c, closed=True, bevel=0):
    """Connect successive YZ profiles with quads, including reentrant lips."""
    m=len(rings[0])
    v=[point for ring in rings for point in ring]
    f=[]
    for j in range(len(rings)-(not closed)):
        a=j*m; b=(a+m)%len(v)
        for i in range(m):
            k=(i+1)%m
            f.append((a+i,a+k,b+k,b+i))
    if not closed:
        f.extend([tuple(range(m-1,-1,-1)),tuple(range(len(v)-m,len(v)))])
    return mesh(name,v,f,c,True,bevel)

def aux_yz_plate(name,pts,x,width,c,b=.3):
    ob=plate(name,pts,x,width,c,b)
    ob.rotation_euler=Euler((pi/2,0,pi/2),'XYZ')
    return ob

def aux_cannula():
    # P28–32. Hollow neck and body end at a machined shoulder; the removable
    # insert enters the bore instead of sharing the body mesh.
    trio(9,0)
    lathe('Sleeve with rolled inner lip',[
        (-80,4.18),(-80,4.35),(-79.98,4.47),(-79.85,4.59),
        (-79.61,4.65),(-79,4.65),(18.96,4.65),(19.12,4.75),
        (19.27,4.8),(22.35,4.8),(22.55,4.75),(22.84,4.70),
        (28,4.70),(28.21,5.07),(28.42,5.63),(28.72,5.86),(29.08,5.9),
        (45.32,5.9),(45.51,5.77),(45.51,5.32),(49.8,5.32),
        (50,5.12),(50,4.24),(49.85,4.11),(-79.75,4.11),(-79.95,4.14)
    ],steel,n=72)
    band('Bore wall',-79.32,-78.57,4.119,dark,.017,52,4.077)
    band('Crimp line',29.12,29.33,5.925,dark,.02,52,5.84)
    band('Neck chamfer',44.94,45.31,5.93,satin,.04,56,5.83)
    band('Laser index band',21.91,22.41,4.82,dark,.04,48,4.68)
    # P30: a raised rectangular pad on the back of the carriage, with a
    # pass-through to the opposite side. The centre is left open.
    trio(9,1)
    lathe('Forged shoulder',[
        (45.5,5.39),(45.5,5.78),(45.58,5.93),(46.4,6.1),(47.8,6.45),
        (48.8,7.12),(55.3,13.9),(56.2,14.38),(58.2,14.38),(58.5,11.8),
        (52,5.98),(51,4.12),(50,4.12),(50,5.39)
    ],satin,n=64)
    band('Outer hub',56.3,81.1,14.52,dark,.47,72,12.09)
    band('Hub edge',80.8,82.19,14.87,steel,.4,64,12.3)
    band('Retaining groove',79.6,80.1,14.56,gun,.06,56,12.5)
    band('Collar line',56.2,56.7,14.55,steel,.08,56,13)
    band('Honed inner stop',60.38,61.23,12.18,satin,.16,56,11.52)
    band('Inner locking race',77,77.5,12.18,gun,.06,52,11.9)
    plate('Integral saddle',[(44,-5),(46,-11),(49,-12),(77,-12),(78,-14),(76,-16.4),(47,-16.4),(44,-14.8)],0,13,satin,.68)
    plate('Forward fork',[(47,-15),(51,-24.8),(54,-26),(54,-22.8),(52,-21.5),(51.8,-19),(53.2,-18),(54,-15)],0,12,dark,.53)
    plate('Rear fork',[(73,-15),(70,-24.8),(67,-26),(67,-22.8),(69,-21.5),(69,-19),(67.7,-18),(67,-15)],0,12,dark,.53)
    block('Lug rim',(60.5,-24.55,0),(16,3.25,12),satin,.88)
    block('Lug threshold',(60.5,-16.72,0),(20,3.5,12),dark,.68)
    for s in (-1,1):
        block('Slideway',(60,-15.3,6.18*s),(31,1.54,1.5),steel,.44)
        block('Backplate rail',(60.5,-26.03,s*4.86),(14.7,.65,.72),steel,.23)
        block('Backplate end',(60.5+7.1*s,-26,0),(.65,.61,9.8),steel,.22)
    block('Inset identification pad',(60.5,-26.12,0),(13.9,.22,9.2),gun,.1)
    for i in range(6):
        w=12.3-1.21*i;h=7.59-1.15*i
        for s in (-1,1):
            block('Stamp border',(60.5,-26.24,s*h*.5),(w,.07,.15),dark,.025)
            block('Stamp return',(60.5+s*w*.5,-26.24,0),(.15,.07,h),dark,.025)
    decal('8',(67,0,14.54),4.6,gun,pi/2)
    trio(9,2)
    seal()
    # Front and rear face seals sit inside the cap. The two tabs are cut
    # into separate latch pads with raised ribs on either side.
    band('Lock lip',-15,-14.5,10.93,grey,.11,52,10.5)
    band('Insert foot',-17.55,-16.94,5.63,grey,.11,56,4.18)
    band('Seat seam',11.0,12.13,10.51,grip,.08,64,10.08)
    band('Pliable entry',11.41,12.23,5.37,ebony,.15,56,3.74)
    band('Valve bore',7.23,11.45,4.24,shadow,.09,56,3.64)
    for s in (-1,1):
        block('Clip backing',(3.7,-3.81,15.46*s),(12.5,10.8,1.36),shadow,.49)
        block('Latch arm',(-1.69,-.43,16.55*s),(6.85,6.15,2.36),grip,.93)
        pin('Latch hinge',(-1.89,-4,16.32*s),(0,1,0),7.35,.95,dark,.15,18)
        for j in (-1,1):
            block('Release guard',(6.66,j*6.37,15.31*s),(11.1,1.22,3.6),iv,.53)
        block('Index recess',(12.34,11.83*s,0),(.51,2.44,5.96),shadow,.2)
        block('Index tongue',(12.59,11.82*s,0),(.37,1.16,3.37),grip,.16)
    block('Size key',(12.34,-8.86,0),(.36,2.63,5.15),dark,.16)
    aux_lens_mark('8',(12.55,-8.83,0),2.69,iv)
    pin('Stopcock bore',(-5.58,-19.7,0),(1,0,0),2.21,1.88,shadow,.14,24,1.45)
    pin('Control backing',(13.26,-19.7,0),(1,0,0),.67,3.06,gun,.18,24,1.14)
    pin('Retainer',(13.78,-19.7,0),(1,0,0),.33,1.7,satin,.1,24,.73)
    for i in range(4):
        block('Tab knurl',(14.17,-15.21+i*.81,0),(.38,.37,2.48),gun,.16)
    for ob in cur.objects:
        ob.location.x+=.082

def aux_obturator():
    # P33–34. The two underside recesses are modelled into the grip rim.
    trio(10,0)
    lathe('Polished blunt nose',[
        (-105,.01),(-104.98,.19),(-104.87,.53),(-104.66,.97),(-104.4,1.25),
        (-103.95,1.58),(-103.28,1.99),(-102.6,2.24),(-100.77,2.72),
        (-99,3.05),(-97.1,3.32),(-95,3.53),(-93.1,3.67),(-91,3.8),
        (-90.4,3.81),(-90.34,3.79),(-90.34,3.1),(-86.7,3.1),
        (-86.5,2.88),(-86.5,.01)
    ],ebony,n=72)
    band('Tip seat',-90.52,-90.30,3.815,shadow,.04,64,3.55)
    trio(10,1)
    lathe('Black core socket',[(-90.33,3.15),(-90.33,3.75),(-90.25,3.81),
          (79.73,3.81),(80.41,3.86),(81.14,3.86),(81.46,3.68),(81.46,2.62),
          (87.42,2.62),(87.73,2.48),(87.73,.01),(-86.32,.01),(-86.32,3.15)],ebony,n=68)
    band('Shoulder stop',78.34,79.13,3.84,gun,.04,48,3.58)
    band('Sealing bead',80.22,81.2,3.975,shadow,.16,48,3.48)
    trio(10,2)
    lathe('Press fit hub',[(81.47,2.68),(81.47,5.67),(81.6,6.08),(81.93,6.33),
          (82.45,6.5),(86.15,6.72),(88,6.9),(89.54,7.3),(98.18,7.56),
          (100,6.4),(100,.01),(87.8,.01),(87.8,2.68)],iv,n=56)
    band('Socket lip',81.49,82.11,4.31,grip,.085,56,3.01)
    band('Inner fillet',85.23,86.52,6.83,grey,.23,48,6.09)
    # Wing outline in the YZ plane. A shorter inside profile gives each
    # wing a concave cup with a smooth rounded ridge on the open side.
    contour=[(1.3,-7.81),(3.51,-8.1),(5.4,-9.1),(7.17,-10.25),
        (8.2,-10.38),(9.1,-10.04),(10.6,-8.71),(12.08,-7.63),(14,-7.08),
        (16.3,-6.96),(17.95,-6.41),(19.24,-5.1),(19.9,-3),(20.08,0)]
    contour+= [(y,-z) for y,z in contour[-2::-1]]
    for s in (-1,1):
        profile=contour if s>0 else contour[::-1]
        def ring(x,k,f=0):
            return [(x+f*(y*.049)**3,s*(10+(y-10)*k),z*k) for y,z in profile]
        aux_cross_section('Wing with hollow palm seat',[
            ring(86.18,.80),ring(85.98,.83),ring(85.91,.88),ring(86,.93),
            ring(86.31,.967),ring(86.97,.992),ring(87.83,1),ring(91,1,-.1),
            ring(94.21,.995,-1.1),ring(97.12,.96,-1.71),ring(99.74,.9,-2.41),
            ring(101.53,.8,-3.01),ring(102.9,.65,-3.35),ring(103.59,.53,-3.62),
            ring(104,.15,-3.64),ring(104,.01,-3.64),
            ring(96.86,.01,-1.2),ring(96.71,.32,-1.2),ring(96.45,.44,-1.3),
            ring(95.88,.53,-1.26),ring(94.62,.62,-1),ring(92.61,.694,-.64),
            ring(90.32,.73,-.3),ring(87.61,.748),ring(86.75,.763)
        ],iv)
        # Spring clip, U-bend and back button.
        block('Spring well',(103.61,0,s*7.44),(2.54,8.33,2.78),shadow,.83)
        tab=[(104.4,6.61),(105,6.84),(105.22,8.71),(104.76,10.58),
            (103.78,11.83),(102,12.81),(99.5,13.37),(86.67,13.37),
            (85.48,12.54),(85.48,9.81),(86.88,9.81),(87.17,11.45),
            (87.54,11.77),(99.35,11.77),(101.81,11.12),(103.36,9.57),(103.75,6.61)]
        ob=plate('Bent retaining spring',[(x,z*s) for x,z in tab],0,5.72,steel,.38)
        ob.rotation_euler.x=pi/2
        block('Steel spring leg',(94.22,0,s*10.74),(14.43,5.06,2.73),dark,1.04)
        for x in (89.1,91.74,94.38,97.02):
            block('Grip rib',(x,0,s*13.42),(.91,5.27,.64),satin,.3)
    block('Grip crown',(98.12,0,0),(13.45,26.32,18.89),iv,5.78)
    pin('Size border',(104.83,5.16,0),(1,0,0),.08,3.33,dark,.02,48,3.01)
    aux_lens_mark('8',(104.93,5.15,0),5.8,dark)
    aux_lens_mark('470008-07',(104.88,-5.02,0),2.31,dark)

def aux_terminal(y,c):
    """Four individual spring leaves around a central male contact."""
    ctr=(0,y,0)
    band('Moulded contact root',29.5,30.78,3.75,c,.34,36,2.04,ctr)
    band('Nickel shoulder',30.38,31.67,3.06,dark,.18,32,1.99,ctr)
    band('Machined shank',31.01,33.46,2.26,steel,.16,32,.01,ctr)
    band('Centre conductor',33.32,44.2,1.81,dark,.12,24,.01,ctr)
    path=[(33.32,2.09),(35.67,2.23),(39,2.39),(42.02,2.32),(44,2.02)]
    for i in range(4):
        angles=[i*pi/2+.062+(pi/2-.124)*j/7 for j in range(8)]
        rings=[]
        for x,r in path:
            ring=[(x,y+r*cos(t),r*sin(t)) for t in angles]
            ring+=[(x,y+1.77*cos(t),1.77*sin(t)) for t in angles[::-1]]
            rings.append(ring)
        aux_cross_section('Spring contact leaf',rings,steel,False,.042)
    lathe('Rounded probe tip',[(43.87,.01),(43.87,1.88),(44.01,2.12),
          (44.32,2.23),(45.07,2.23),(45.65,2.08),(46.4,1.54),(46.79,.91),
          (46.88,.46),(46.9,.01)],satin,ctr,n=28)

def aux_lead(isBlue):
    # P35, P36. Separate plug geometries, recessed sockets and keyed inserts.
    k=11 if isBlue else 12
    c=blue if isBlue else green
    trio(k,0)
    ctr=(0,-23,6)
    lathe('Receiver strain relief',[(-67.5,3.1),(-67.5,3.72),(-66.9,4.22),
          (-65.24,4.45),(-63.36,4.52),(-61.44,5.51),(-59,6.51),
          (-56,6.82),(-55,3.1)],c,ctr,n=36)
    for x in (-66.2,-64.6):
        band('Boot rib',x,x+.5,4.63,c,.14,32,4.11,ctr)
    if isBlue:
        block('Twin receiver shell',(-48.7,-23,6),(24.82,22.45,18.24),c,4.07)
        block('Moulded parting lip',(-47.94,-23,6),(23.5,22.66,.53),c,.26)
        block('Contact guard',(-37.3,-23,6),(3.34,21.81,17.71),c,1.53)
        aux_yz_plate('Figure eight insulator',[(y-23,z+6) for y,z in [
            (-9.36,0),(-8.81,-3.2),(-6.51,-4.97),(-4.44,-5.63),(0,-4),
            (4.44,-5.63),(6.51,-4.97),(8.81,-3.2),(9.36,0),(8.81,3.2),
            (6.51,4.97),(4.44,5.63),(0,4),(-4.44,5.63),(-6.51,4.97),(-8.81,3.2)]],
            -34.67,3.51,ebony,.51)
        for s in (-1,1):
            block('Finger shelf',(-47.7,-23+10.6*s,6),(14.2,1.44,8.18),c,.65)
    else:
        lathe('Round receiver barrel',[(-61,.01),(-61,5.67),(-60.48,6.38),
            (-58,7.63),(-52,8.84),(-49,9.04),(-39,9.04),(-38.4,8.7),
            (-38.4,6.71),(-40,6.42),(-40,.01)],c,ctr,n=48)
        band('Insulating boss',-40.23,-31.78,6.95,ebony,.51,44,3.08,ctr)
        for i in range(12):
            t=2*pi*i/12
            pin('Insulator spline',(-38.5,-23+6.69*cos(t),6+6.69*sin(t)),(1,0,0),6.44,.68,ebony,.18,10)
        band('Receiver rim',-39.38,-38.39,9.12,c,.2,40,7.68,ctr)
    for y in ((-27.32,-18.68) if isBlue else (-23,)):
        p=(0,y,6)
        band('Recess rim',-35.5,-31.4,3.69,ebony,.35,36,2.43,p)
        band('Conductive sleeve',-36,-31.91,2.51,steel,.13,32,2.02,p)
        band('Recess depth',-35.4,-32.14,2.07,shadow,.13,32,1.88,p)
        band('Contact bottom',-35.44,-35.18,2.04,shadow,.06,24,.01,p)
    trio(k,1)
    pts=[(-58.4,-23,6),(-68.6,-23,6),(-75.5,-17.7,6),(-77.7,-10.5,6)]
    for j in range(85):
        t=pi-(10.5*pi)*j/84
        r=78+j*.47
        pts.append((cos(t)*r,sin(t)*r*.89,6-j*.143))
    pts.extend([(45,95,-11),(75,70,-16),(82,12,-16),
        (55,-33,-16),(4,-55,-15),(-32,-46,-14),(-46,-22,-12),
        (-47,4,-8),(-40,17,-3),(-26,21,-.4),(-10,21,0)])
    tube('Over-under silicone lead',pts,3.13,c,6,18)
    band('Plug tail',-21.7,-20.83,3.22,c,.15,30,2.74,(0,21,0))
    trio(k,2)
    # Flattened moulding around the pins tapers into a round strain relief.
    profiles=[]
    for x,w,h,e in [(-14,3.64,3.64,1),(-13.4,4.03,4.03,1),
        (-11.5,4.16,4.16,1),(-3.77,4.95,4.95,.94),(-1.1,5.72,5.44,.87),
        (1.41,8.67,6.46,.81),(6.27,12.41,7.12,.74),(12.61,15.42,7.53,.64),
        (18.43,17.53,7.95,.54),(24.17,18.08,8.12,.49),(28.51,18.08,8.15,.48),
        (29.33,17.87,7.93,.48),(29.86,17.32,7.42,.49),(30,16.93,7.05,.51)]:
        def power(v):return math.copysign(abs(v)**e,v)
        profiles.append([(x,21+w*power(cos(pi*j/24)),h*power(sin(pi*j/24))) for j in range(48)])
    aux_cross_section('Contoured terminal shell',profiles,c,False)
    for s in (-1,1):
        tube('Mould seam',[(row[0][0],21+s*(row[0][1]-21),0) for row in profiles[1:-1]],.14,c,3,8)
    for i in range(3):
        band('Cable boot flange',-11+i*2.42,-10.39+i*2.42,4.44+i*.231,c,.21,32,3.81,(0,21,0))
    for y in ((9,33) if isBlue else (6.8,16.1,34.5)):
        aux_terminal(y,c)
    mid=21 if isBlue else 25
    block('Recessed key',(30.41,mid,0),(2.41,7.4,8.27),shadow,.66)
    block('Index block',(31.21,mid,0),(3.51,5.78,7.02),ebony,.71)
    if isBlue:
        pin('Pilot seat',(32.71,21,0),(1,0,0),.55,2.21,dark,.08,24)
        pin('Pilot pin',(33,21,0),(1,0,0),2.39,1.55,steel,.51,24)
    else:
        block('Index tongue',(32.81,mid,.5),(.74,3.41,1.89),gun,.28)
    for j in range(3):
        block('Embossed index',(21+j*2.3,21,8.04),(.62,7.8,.53),c,.24)

def aux_round_polygon(p,f=.185):
    """Short tangents retain the forged outline while rounding each corner."""
    out=[]
    for a,b in zip(p,p[1:]+p[:1]):
        t=min(f,1.32/max(.1,math.dist(a,b)))
        for u in (t,1-t):
            out.append((a[0]+u*(b[0]-a[0]),a[1]+u*(b[1]-a[1])))
    return out

def aux_clips(big):
    # P43–46. The base of the jaws has a genuine clevis with a through
    # window. The guide rails and stops sit on the inboard jaw surfaces.
    k=13 if big else 14
    trio(k,0)
    ctr=(0,38,0)
    length=26.1 if big else 22.96
    spread=1 if big else .758
    height=3.67 if big else 2.97
    band('Distal ferrule',-197.46,-195,4.76,satin,.22,48,3.39,ctr)
    band('Drive bush',-197.7,-195.23,3.51,gun,.14,40,1.88,ctr)
    band('Roller axle stem',-200.89,-194,1.36,dark,.17,36,.01,ctr)
    for s in (-1,1):
        def jaw(pt):
            x,w=pt
            return (-201.82-x*length,38+w*s*spread)
        jawbody=[(-.188,1.22),(-.07,.48),(.013,.31),(.13,.86),(.34,2.44),
            (.71,4.54),(.93,5.36),(1,5.52),(1.005,6.36),(.972,6.72),
            (.88,6.72),(.68,6.21),(.29,4.89),(.15,4.43),(.04,3.49),
            (-.093,3.08),(-.165,2.78)]
        plate('Forged guide jaw',aux_round_polygon([jaw(q) for q in jawbody]),0,height,steel,.25)
        for h in (-1,1):
            rail=[(.157,1.13),(.34,2.42),(.71,4.54),(.945,5.35),
                  (.973,5.42),(.97,4.79),(.9,4.74),(.72,3.99),(.35,1.89),(.167,.74)]
            plate('Clip channel flange',[jaw(q) for q in rail],h*(height*.5-.46),.76,satin,.15)
        plate('Heel of channel',[jaw(q) for q in [(.14,.96),(.201,.44),(.251,.71),(.241,1.95)]],0,height*.79,dark,.14)
        plate('Lip at nose',[jaw(q) for q in [(.927,5.57),(.948,4.54),(.994,4.72),(1,5.78)]],0,height*.85,satin,.21)
        # The cheeks leave an open centre for the linkage and axle.
        cheek=[(-197.18,1.71),(-201.6,1.21),(-204.43,.92),(-206.12,1.55),
               (-204.7,3.38),(-202.66,4.1),(-199.3,4.31),(-197.1,4.29)]
        plate('Bifurcated steel sleeve',[(x,38+s*y) for x,y in cheek],0,5.43,satin,.63)
        for h in (-1,1):
            plate('Clevis keeper',[(-201.39,38+s*.41),(-202.7,38+s*.97),
                (-202.9,38+s*2.13),(-200.67,38+s*3.44),(-197.28,38+s*3.36),
                (-197.36,38+s*2.03),(-200.34,38+s*1.31)],h*2.92,1.06,steel,.19)
        pin('Link roller',(-198.88,38+s*1.14,-2.09),(0,0,1),4.18,.76,gun,.1,18)
    pin('Through axle',(-201.84,38,-3.2),(0,0,1),6.4,1.56,dark,.15,32)
    for s in (-1,1):
        pin('Thrust ring',(-201.84,38,s*2.7),(0,0,s),.61,1.95,satin,.09,32,1.34)
        aux_screw((-201.84,38,s*3.23),(0,0,s),1.32,steel,False)
    trio(k,1)
    lathe('Hollow applier shaft',[(-195,3.41),(-195,4.39),(-194.87,4.66),
        (-194.67,4.77),(-192.41,4.77),(-192.26,4.72),(-192.04,4.72),
        (-191.92,4.77), (88.32,4.77),(89.18,4.71),(92.04,4.71),
        (92.22,4.5),(92.22,3.98),(103.69,3.98),(104,3.71),(104,3.41)],steel,ctr,n=68)
    band('Actuating rod',-194.91,102.57,1.38,dark,.2,32,.01,ctr)
    band('Sleeve score',-192.25,-192.04,4.729,gun,.023,48,4.58,ctr)
    band('Neck flange',89.17,91.98,4.99,satin,.26,56,4.6,ctr)
    band('Shaft wiper',91.76,92.57,4.83,ebony,.06,48,4.01,ctr)
    band('Rear bushed stop',99.81,102.82,3.51,gun,.2,36,1.57,ctr)
    trio(k,2)
    color=beige if big else purple
    # Scalloped polymer collar with three broad finger lands. Its flank
    # is concave between the lands, leaving space for the applier valve.
    rings=[]
    for x,r,d in [(92.37,4.09,0),(92.37,5.27,0),(92.64,6.2,.02),
        (93,6.91,.05),(94.82,8.62,.46),(98.31,10.25,.63),(104.78,12.71,.84),
        (111.54,14.91,1),(117,15.81,1),(121,16.31,1),(123,16.23,1),
        (124.31,15.81,1),(125,15.2,.92),(125.24,14.58,.88),
        (125.24,6.03,.07),(124.81,5.19,0),(110.11,5.19,0),(104.44,4.09,0)]:
        row=[]
        for j in range(72):
            t=pi*j/36
            radius=r*(1+.135*d*cos(3*t)-.018*d*cos(6*t))
            row.append((x,38+radius*cos(t),radius*sin(t)))
        rings.append(row)
    aux_cross_section('Three-lobed grip collar',rings,color)
    band('Grip bearing',124.55,126.1,6.26,gun,.29,40,3.71,ctr)
    band('Grip thrust washer',125.71,126.63,5.8,steel,.11,44,3.72,ctr)
    arm=[(120,42),(137,42.7),(151.2,43),(156.1,42.5),(165,36),(170,33.3),
         (174,32.1),(179,33),(193,39),(192,36),(180,28),(169,25),(163,25),
         (155,30),(149,32),(145,29),(143,20),(142,7),(145,-1),(142,-10),
         (142,-23),(139,-24),(135,6),(137,19),(137,29),(133,33),(120,34)]
    back=[(150,45),(157,47.1),(158,48),(162,41),(167,33),(173,24),(183,15),
          (191,4),(197,-5),(204,-19),(209,-32),(213,-47),(215,-56),(216,-65),
          (213,-63),(208,-47),(198,-25),(187,-5),(171,10),(162,20),(159,35)]
    plate('Stationary forged grip',aux_round_polygon(arm),0,7.51,steel,1.02)
    plate('Swept moving lever',aux_round_polygon(back),.51,6.22,satin,1.02)
    for h in (-1,1):
        plate('Pivot wing',aux_round_polygon([(150.11,36.87),(154.67,42.94),
            (163.11,34.01),(166.6,30.92),(165.71,26.17),(162.67,24.02),
            (159.86,24.11),(156,27.55)]),h*3.3,1.06,steel,.28)
        pin('Joint shoulder',(161,29,3.68*h),(0,0,h),.51,4.5,dark,.1,36,3.28)
        aux_screw((161,29,4.1*h),(0,0,h),3.46,steel)
        aux_screw((139.17,3.24,3.72*h),(0,0,h),1.42,satin,False)
        block('Spindle key',(148.13,39.32,h*3.7),(5.35,.72,.44),gun,.2)
    pin('Lever spindle',(161,29,-4.09),(0,0,1),8.18,3.71,satin,.18,40)
    tube('Finger ring',[(141,-14,0),(143,-46,0),(141,-61,0),(135,-68,0),
        (123,-65,0),(115,-42,0),(114,-20,0),(119,-10,0),(128,-7,0),(137,-9,0)],
        1.72,steel,10,24,True,1.62)
    if not big:
        # P46 has a return spring spanning between the handles.
        tube('Return leaf',[(141,-49,0),(142,-36,0),(146,-14,0),(151,-2,0),
            (157,2,0),(165,-.3,0),(183,-11,0),(196,-25,0),(203,-37,0)],
            .93,steel,7,16,False,2.07)
        for x,y in [(142,-42),(158,1.39),(190,-18),(201.69,-34.7)]:
            pin('Spring rivet',(x,y,-1.78),(0,0,1),3.88,1.41,satin,.2,20)
            aux_screw((x,y,2),(0,0,1),1.15,steel,False)
    x=110 if big else 139
    origin=(x,38,0); axis=(0,1,0)
    band('Cleaning port',3,16.47,3.29,dark,.27,36,1.67,origin,axis)
    band('Port neck',14.81,18.75,2.73,steel,.24,32,1.76,origin,axis)
    band('Valve retaining ring',16.26,17.06,3.41,satin,.13,32,2.41,origin,axis)
    band('Valve tether washer',12.97,14.44,4.12,ebony,.25,32,2.89,origin,axis)
    tube('Tether',[(x,51.36,0),(x+5.6,50.88,0),(x+12,50.42,0),
         (x+18,49,0)],1.47,ebony,5,12,False,1.31)
    pin('Cap skirt',(x+18,49,-4.72),(0,0,1),9.46,5.32,ebony,.53,36,3.39)
    pin('Cap end',(x+18,49,-4.73),(0,0,1),2.32,5.31,ebony,.43,36)
    for i in range(13):
        t=i*2*pi/13
        pin('Cap grip',(x+18+5.22*cos(t),49+5.22*sin(t),-3.46),
            (0,0,1),7.32,.41,ebony,.17,10)

def aux_scope():
    # P48–50. Keep the existing body at the original mounting point. The
    # training viewer shows the exposed optical face rather than the cap.
    trio(15,0)
    band('Rigid optical shaft',-261.54,157,4.46,steel,.41,68,3.98)
    band('Shaft interface',150.66,153.15,4.66,satin,.15,48,3.92)
    band('Shaft seal',151.35,151.77,4.68,dark,.06,48,4.5)
    band('Distal seal',-261.75,-261.32,4.46,dark,.05,48,3.98)
    t=pi/6
    origin=Vector((-268.31,0,0)); normal=Vector((-cos(t),0,sin(t)))
    def cut(x,r,oblique=True):
        return [(x+(r*sin(i*pi/32)*math.tan(t) if oblique else 0),
                 r*cos(i*pi/32),r*sin(i*pi/32)) for i in range(64)]
    aux_cross_section('Bevelled thirty degree lens crown',[
        cut(-268.33,3.99),cut(-268.4,4.19),cut(-268.36,4.28),
        cut(-268.24,4.39),cut(-268.08,4.46),cut(-267.77,4.47),
        cut(-261.87,4.47,False),cut(-261.41,4.42,False),
        cut(-261.41,3.97,False),cut(-267.77,3.94)
    ],satin)
    aux_cross_section('Recessed window bed',[
        cut(-268.16,.01),cut(-268.16,3.99),cut(-267.82,4.01),cut(-267.82,.01)
    ],ebony)
    def site(y,z):
        return origin+Vector((z*math.tan(t),y,z))
    for s in (-1,1):
        p=site(1.81*s,0)
        pin('Optic bezel',p-.21*normal,normal,.27,1.57,gun,.06,32,1.27)
        pin('Inner lens barrel',p-.22*normal,normal,.19,1.32,shadow,.03,32,.94)
        lathe('Convex coated glass',[(-.18,.01),(-.18,1.06),(-.095,1.07),
            (.003,.87),(.079,.42),(.084,.01)],glass,p,normal,36)
        for y in (-1.21,1.21):
            p=site(y,s*2.29)
            pin('Light guide ring',p-.19*normal,normal,.22,.84,dark,.04,24,.6)
            pin('Light guide',p-.15*normal,normal,.16,.62,grey,.04,24)
        pin('Alignment stud',site(0,s*3.46)-normal*.16,normal,.13,.29,satin,.04,16)
    trio(15,1)
    camera_body()
    body=cur
    boot=next(o for o in body.objects if o.name.startswith('Flexible boot'))
    band('Front trim',175.96,177.19,25.04,gun,.27,56,20)
    band('Rear seal',245.94,246.85,13.99,gun,.25,56,12.69)
    for i in range(3):
        a=2*pi*i/3+pi/6
        aux_screw((246.59,21.7*cos(a),21.7*sin(a)),(1,0,0),1.83,steel,False)
    for s in (-1,1):
        z=s*11
        pin('Drive thrust washer',(155.7,-4.6,z),(-1,0,0),.52,6.98,steel,.13,32,6.43)
        pin('Drive hub',(155.61,-4.6,z),(-1,0,0),.48,2.47,dark,.09,26,1.61)
        for j in (-1,1):
            pin('Drive port',(155.53,-4.6+j*4.3,z+j*1.5),(-1,0,0),.27,1.25,gun,.08,18)
            pin('Drive port centre',(155.39,-4.6+j*4.3,z+j*1.5),(-1,0,0),.23,.63,shadow,.06,14)
        for y in (-24.7,-9.3):
            pin('Locating pin',(158.46,y,6.35*s),(-1,0,0),1.14,1.37,gun,.22,20)
        block('Lock socket lip',(157.91,-19.64,15.67*s),(1.84,12.76,6.36),grip,.78)
        block('Lock recess',(156.98,-19.64,15.67*s),(.38,11.51,4.92),shadow,.18)
        for i in range(4):
            block('Latch texture',(165.56+i*1.55,-18.52,s*24.63),(.55,8.97,.31),grip,.12)
    aux_screw((214.06,27.12,0),(0,1,0),2.86,steel,False)
    block('Underside label seat',(210.31,0,-24.48),(54.15,25.7,2.93),dark,1.34)
    plate('Reversed black label',[(194.1,-8.51),(225,-8.51),(225,8.51),(201.64,8.51)],-26,.42,ebony,.17)
    tag=decal('30°',(211.53,-.3,-26.33),16.8,satin)
    tag.rotation_euler.x=pi
    trio(15,2)
    cur.objects.link(boot)
    body.objects.unlink(boot)
    # The original dressed cable route is shared with the room props.
    tube('Coiled optical tether',curve,6.68,cable,7,20)
    ctr=(0,46,-19)
    lathe('Cable taper',[(-95,.01),(-95,6.78),(-89,6.84),(-84,6.92),
          (-62,7.63),(-51,8.23),(-38,9.37),(-24,11.2),(-16,13.52),
          (-7,15.87),(-2,16),(-2,.1)],cable,ctr,n=44)
    # A flat keyed body and chamfered nose follow the two-section outline
    # in P49. The data slot is set behind a rectangular rim on the front.
    yz=[(-17,-4),(-16,-6.3),(-6.7,-13.26),(-3.41,-14.25),(13.6,-14.25),
        (16.4,-12.41),(17.04,-10.9),(17.04,10.9),(16.4,12.41),
        (13.6,14.25),(-3.41,14.25),(-6.7,13.26),(-16,6.3),(-17,4)]
    def shape(x,s):
        return [(x,46+y*s,-15+z*s) for y,z in yz]
    aux_cross_section('Moulded connector boot',[shape(-14.1,.73),shape(-11.8,.85),
        shape(-9,.96),shape(-6.21,.997),shape(-4.66,1),shape(1,1)],cable,False,.57)
    aux_cross_section('Keyed optical plug',[shape(1,.98),shape(1.22,1),shape(43.33,1),
        shape(44.03,.99),shape(47.22,.84),shape(47.42,.81)],iv,False,.43)
    aux_yz_plate('White collar',[(46+y*1.05,-15+z*1.05) for y,z in yz],1.22,2.12,grey,.72)
    p=(0,38,-14)
    band('Signal ferrule',47.12,48.85,4.18,satin,.37,36,.01,p)
    band('Signal pin',48.54,67.13,3.13,steel,.32,36,.01,p)
    band('Probe recess',65.92,67.38,3.18,gun,.11,32,2.89,p)
    band('Probe cap',67.24,73.05,3.58,steel,1,36,1.18,p)
    band('Probe insulator',69,70.2,3.59,dark,.08,32,3.27,p)
    band('Probe window',71.74,72.65,1.27,glass,.18,28,.01,p)
    block('Data recess',(47.46,51.6,-15),(.88,7.62,20.72),shadow,.38)
    for s in (-1,1):
        block('Socket side lip',(47.94,51.6+s*3.81,-15),(1.69,.71,20.51),dark,.32)
        block('Socket end lip',(47.94,51.6,-15+s*10.18),(1.69,7.66,.71),dark,.32)
        block('Contact strip',(48.04,51.6+s*1.96,-15),(.76,1.31,18.19),ebony,.34)
        for i in range(13):
            block('Gold contact',(48.42,51.6+s*1.71,-23.11+i*1.35),(.29,.94,.52),gold,.12)
    decal('30°',(22,50,-.65),10.23,dark)

aux_cannula()
aux_obturator()
aux_lead(True)
aux_lead(False)
aux_clips(True)
aux_clips(False)
aux_scope()
