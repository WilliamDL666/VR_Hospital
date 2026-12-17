"""A segments. The two supplied side views guide silhouettes, not hidden dimensions."""
pearl=mat('Satin 316 neutral • cheek',0xc7c6c8,.883,.302)
blade_m=mat('Machined flat',0xbbbbc2,.87,.248)
rope=mat('Pull cable • nickel',0x9f9fa3,.91,.335)
drum=mat('Hardened pivot roller',0x82828a,.89,.249)
lip_m=mat('Polished rim',0xe2e0e1,.93,.16)
joint=mat('Stainless channel',0x58585f,.79,.28)
soot=mat('Under centre plate',0x252329,.48,.35)
jawpad=mat('Carbide jaws',0x838186,.79,.37)
cathode=mat('Micro grip diamond film',0x383639,.7,.29)
def arc2(x,y,r,a,b,n=8):
    return [(x+r*cos(t),y+r*sin(t)) for t in np.linspace(a*pi/180,b*pi/180,n+1)]
def bore(thing,cutter):
    # Small-scale booleans computed in local millimetres. Keep the base bevel live.
    for o in (thing,cutter):
        for v in o.data.vertices:v.co*=1000
    for m in thing.modifiers:m.show_viewport=False
    bt=thing.modifiers.new('Window','BOOLEAN');bt.object=cutter;bt.operation='DIFFERENCE';bt.solver='EXACT'
    bpy.context.view_layer.update()
    dg=bpy.context.evaluated_depsgraph_get();raw=thing.data
    thing.data=bpy.data.meshes.new_from_object(thing.evaluated_get(dg),depsgraph=dg)
    thing.modifiers.remove(bt)
    for v in thing.data.vertices:v.co*=.001
    if raw.users==0:bpy.data.meshes.remove(raw)
    bpy.data.objects.remove(cutter,do_unlink=True)
    for m in thing.modifiers:m.show_viewport=True
    for f in thing.data.polygons:
        if abs(f.normal.z)>.9999:f.use_smooth=False
    thing.data.update()
def slotbolt(x,y,z,r,s,rot=0,slit=False):
    origin=(x,y,z*s);normal=(0,0,s)
    def disc(label,profile,c,n=32):
        lathe(label,[(l*r,t*r) for l,t in profile],c,origin,normal,n)
    disc('Flush seat • annular groove',[(-.12,.56),(-.12,1.12),(.012,1.12),(.033,1.05),(.019,.53)],soot)
    disc('Countersunk washer',[(-.05,1.06),(-.011,1.15),(.02,1.14),(.037,1.11),(.038,1.04),(.009,1.01)],lip_m)
    disc('Recess floor',[(-.1,.001),(-.08,.99),(.043,.98),(.043,.001)],joint)
    if slit:
        for half in (0,pi):
            pts=[]
            for t in np.linspace(.135,pi-.135,23):
                a=t+half+rot
                pts.append((x+.968*r*cos(a),y+.968*r*sin(a)))
            plate("Milled slotted cap",pts,s*(z+.121*r),.19*r,blade_m,.049*r)
        return
    n=48;v=[];faces=[]
    for j,(rad,h) in enumerate([(.96,-.04),(.966,.063),(.907,.175),(.742,.21),(.52,.214),(.46,.185),(.422,.035)]):
        for i in range(n):
            a=2*pi*i/n+rot;u=r*(rad+(.095*cos(6*(a-rot)) if j>=4 else 0))
            v.append((x+u*cos(a),y+u*sin(a),s*(z+h*r)))
            if j:
                a1=(j-1)*n+i;a2=(j-1)*n+(i+1)%n
                faces.append((a1,a2,a2+n,a1+n)[::s])
    mesh('Six lobe socket head',v,faces,blade_m)
def wrist(k):
    one=k in (1,7)
    x=-263 if one else -262
    # Thin shell with opposing open, capsule-shaped inspection ports.
    band('Pressed distal liner',-247.94,-242.1,4.04,pearl,.22,52,3.37)
    band('Joint seal',-248.14,-247.83,3.88,joint,.08,42,2.76)
    end=-251.64 if one else -250.4
    shell=lathe('Carriage • inspection ferrule',[(end,3.08),(end,3.86),(end+.06,3.96),(end+.22,4.01),(-248.27,4.02),(-248.09,3.99),(-248.02,3.89),(-248.02,3.11)],blade_m,n=68)
    cx=-249.47 if one else -249.3
    w=.62 if one else .34
    sy=-.82 if one else -.37
    cut=arc2(cx,sy+1.06,w,0,180,11)+arc2(cx,sy-1.06,w,180,360,11)
    bore(shell,plate('cut form',cut,0,11,shadow,0))
    b=shell.modifiers.new('Ground edge','BEVEL');b.width=.000059;b.segments=3;b.harden_normals=True
    shell.modifiers.new('Keep radial normals','WEIGHTED_NORMAL')
    band('Exposed interior liner',end-.27,-242.11,2.74,soot,.2,32,2.18)
    band('Interlock ferrule',cx-.49,cx+.49,2.79,joint,.09,32,2.65)
    band('Pressed crimp',-247.956,-247.88,4.044,drum,.019,48,3.84)
    for j in range(2):
        band('Tool witness',-242.5-j*.091,-242.473-j*.091,4.047,blade_m,.006,44,4.03)
    # Side cheeks are the bent continuations of the windowed ferrule.
    for s in (-1,1):
        yp=[(end+1.15,2.72),(end+.13,2.98),(-252,3.2),(-255.67,3.21),(-257.7,3.24),(-259,3.02),(-259.75,2.55),(-259.6,2.26),(-257.08,2.53),(-252.64,2.52),(end-.21,2.27),(end+.01,1.69),(end+.03,.92),(end+.37,.68),(end+.72,.68)]
        plate('Fork • ground side rail',[(xx,yy*s) for xx,yy in yp],0,4.61,pearl,.17)
        plate('Inside track',[(end+.27,s*2.64),(-257.8,s*2.63),(-257.3,s*2.39),(end+.08,s*2.38)],0,3.19,drum,.074)
        for side in (-1,1):
            tube('Satin rail radius',[(end+.08,s*2.94,side*2.11),(-252.55,s*3.02,side*2.09),(-256.2,s*3.06,side*2.099),(-258.8,s*2.92,side*2.001)],.135,lip_m,3,8)
    # Orthogonal pulleys, annular grooves and flexible traction wires, visible edge-on.
    for ax,xx in enumerate((-255.65,-252.54)):
        pin('Stack pivot',(xx,-3.26,0),(0,1,0),6.52,.68,gun,.062,24)
        for s in (-1,1):
            pin('Cross cap',(xx,s*3.17,0),(0,s,0),.145,1.028,pearl,.056,24,.52)
            pin('Peened rivet',(xx,s*3.14,0),(0,s,0),.214,.48,lip_m,.06,20)
            pin('Axle spacer',(xx,s*.43,0),(0,s,0),2.12,.83,joint,.11,20,.62)
            for i in range(2):
                r=1.42-.12*ax+.03*i
                yy=s*(1.14+i*.825)
                lathe('Pull wheel • cable groove',[(-.36,.73),(-.36,r-.12),(-.31,r-.025),(-.252,r),(-.17,r),(-.125,r-.075),(-.112,r-.195),(.115,r-.195),(.137,r-.075),(.164,r),(.25,r),(.34,r-.04),(.36,r-.12),(.36,.73)],drum if i==0 else blade_m,(xx,yy,0),(0,1,0),28)
                lathe('Tendon wrap',[(-.135,r-.21),(-.097,r-.095),(0,r-.064),(.097,r-.095),(.135,r-.21)],rope,(xx,yy,0),(0,1,0),28)
        if not one:
            block('Lower carrier boss',(xx,-2.793,1.52),(2.69,.98,1.58),blade_m,.36)
            slotbolt(xx,-2.58,2.35,.754,1,.5+ax)
    plate('Drive link • tungsten spine',[(-262.85,1.22),(-260,1.73),(-257.84,1),(-248.44,.664),(-248.44,-.57),(-257.9,-.73),(-260.94,-1.45)],0,2.33,joint,.15)
    for s in (-1,1):
        for i in (-1,1):
            tube('Tension return', [(-247.28,s*.85,i*1.067),(-252.54,s*1.14,i*1.19),(-255.65,s*1.14,i*1.34),(-258.99,s*1.32,i*1.14),(-261.3,s*1.29,i*.67)],.108,rope,4,8)
        plate('Free linkage',[(end+.25,.93),(-256.4,.8),(-259.72,.74),(-259.45,-.93),(-256.73,-.59),(end+.2,-.48)],s*1.82,.74,blade_m,.128)
        if one:
            pts=[(-260.4,3.13),(-258.74,2.87),(-257.93,2.48),(-257.18,1.81),(-256.42,1.45),(-255.23,1.08),(-251.83,1.11),(-251.54,.964),(-251.49,.41),(-256.86,.055),(-258.19,-.26),(-258.7,-.92),(-258.85,-2.37),(-258.97,-2.82),(-259.98,-3.02),(-261.6,-2.91),(-262.98,-2.48)]
            pts+=arc2(-262.36,-.18,2.49,-105,-225,12)+[(-263.09,2.4),(-262.02,2.9)]
            plate('Scissor plate • curved return',pts,s*2.05,1.16,pearl,.14)
            slotbolt(x-.055,-.24,2.635,.656,s,.14)
            slotbolt(-256.64,.822,2.635,.55,s,.43)
            pin('Follower bearing',(-258.18,-1.528,1.58*s),(0,0,s),.74,.951,drum,.14,28)
            pin('Follower • cap',(-258.18,-1.528,2.24*s),(0,0,s),.14,.725,blade_m,.052,22,.32)
        else:
            pts=arc2(x,.5,2.18,88,269,15)+[(-258.89,-1.64),(-258.67,-1.52),(-258.65,-.25),(-258.25,.42),(-257.78,.77),(-257.23,.87),(-255.91,.95),(-255.67,1.079),(-255.73,1.66),(-256.12,2.08),(-258,2.44)]
            plate('Bipolar • drop cheek',pts,s*2.04,1.12,pearl,.18)
            slotbolt(x+.027,.46,2.607,1.054,s,.035,True)
            plate('Swing seat',[(x-.52,2.82),(x-1.76,2.56),(x-3.31,1.91),(x-4.22,.62),(x-3.98,-.67),(x-2.57,-1.84),(x+.33,-2.1),(x+1.91,-1.97),(x+2.44,-1.35),(x-1.24,.94)],s*1.152,.78,blade_m,.23)
    pin('Shared pivot shaft',(x,0,-2.19),(0,0,1),4.38,1.38,drum,.14,27)
    return x

def jaw10(k,x):
    if k==7:
        plate('Insulated stem',[(x-1,1.51),(x-4,1.64),(x-8,.98),(x-8,-1.48),(x-2,-1.36),(x+1,-1.18)],0,2.68,cathode,.36)
        band('Sleeved hook guard',x-12,x-5.32,1.69,ebony,.34,34)
        band('Ceramic break',x-12.84,x-11.76,1.48,iv,.3,28)
        tube('Hook • working return',[(x-12,0,0),(x-16.49,-1.36,0),(x-18.24,-1.01,0),(x-18.38,1.76,0),(x-17.35,3.68,0),(x-16.67,4.29,0)],.694,blade_m,7,18)
        return
    for s in (-1,1):
        def plan(arr):
            return [(x-a,s*b) for a,b in arr]
        plate('Jaw drive leaf',plan([(-1,1.23),(1,1.74),(2.96,1.69),(4.26,1.25),(5.64,.47),(6.8,.16),(6.07,-.52),(4.3,-.92),(2.53,-1.32),(-.96,-1.18)]),s*.547,1.052,blade_m,.126)
        a=(0,.185,.286,.237,.263,.239,.201,.22,.224)[k]
        def pairs(values):return [(x-u,s*(h+a*u)) for u,h in values]
        if k==1:
            plate('Scissors • relieved heel',pairs([(1,1.09),(4,1.82),(7.28,1.8),(9,1.7),(12.3,1.46),(15.3,.93),(17.84,.14),(19.4,-.61),(19.62,-.894),(19.22,-1.09),(15,-.8),(11,-.68),(7.2,-.71),(4,-1.26),(2,-1.24)]),s*.524,.904,pearl,.106)
            plate('Scissors • honed face',pairs([(5.67,.19),(8.8,.18),(13.3,.027),(17.8,-.51),(19.52,-.94),(19.15,-1.12),(15,-.88),(11,-.74),(7,-.79),(5.98,-.96)]),s*.525,1.019,lip_m,.03)
            pin('Scissors • stop stud',(x-3.11,s*1.348,s*.912),(0,0,s),.36,.679,lip_m,.09,25)
            slotbolt(x-3.11,s*1.348,1.274,.476,s,.427)
            continue
        if k in (3,4,5):
            length={3:18.42,4:20.24,5:21.1}[k]
            w={3:2.05,4:2.23,5:2.57}[k]
            def place(thing):
                for v in thing.data.vertices:
                    t,h,d=v.co*1000
                    v.co=Vector((x-t,s*(t*a+d),s*h))*.001
                thing.data.update()
            def pill(u,v,r):return arc2(u,0,r,90,270,12)+arc2(v,0,r,-90,90,12)
            u=plate('Jaw • broad open fenestration',pill(6.2,length-w,w),0,2.18 if k==4 else 1.52,pearl if k!=3 else drum,.25)
            bore(u,plate('window',pill(7,length-w-.57,w-(1.12 if k==4 else .92)),0,5,joint,0))
            place(u)
            plate('Jaw bolster',pairs([(1,1.23),(3.7,1.02),(6.7,.86),(6.4,-.758),(4.68,-1.01),(2,-1.08)]),0,3.48,blade_m,.218)
            for j in (-1,1):
                d=w-.55
                for t in np.arange(6.35,length-w+.45,.83 if k!=4 else 1.055):
                    h=-1.04 if k==4 else -.73
                    plate('Grip • ground trapezoid',pairs([(t-.316,h+.18),(t+.329,h+.18),(t+.125,h-.29),(t-.104,h-.29)]),j*d,.804,lip_m,.047)
            if k==4:
                for j in (-1,1):
                    plate('Opposing V prong',pairs([(length-1.84,.15),(length-.34,.35),(length+.21,-.75),(length-.14,-1.8),(length-.69,-1.45)]),j*.617,.86,blade_m,.086)
            continue
        if k==2:
            path=[(1.6,1.03),(3.35,1.36),(5.04,1.49),(7.42,1.47),(9.71,1.23),(11.84,.87),(14.34,.33),(16.72,-.505),(18.01,-1.37),(18.27,-1.91),(17.94,-2.11)]
            def edge(u):return -.824-.00825*(u-6)**2
            path+=[(t,edge(t)) for t in np.linspace(17.46,5,14)]+[(3.56,-1.245),(1.78,-1.08)]
            plate('Maryland • swept beak',pairs(path),0,1.611,blade_m,.134)
            for t in np.arange(4.91,17.74,.697):
                h=edge(t)
                plate('Atraumatic fine serration',pairs([(t-.316,h+.21),(t+.333,h+.21),(t+.057,h-.29),(t-.14,h-.25)]),0,1.48,pearl,.046)
            plate('Hooked heel • reinforcement',pairs([(1.84,1.23),(3.83,1.38),(5.83,1.02),(5.34,.17),(4.84,-.14),(3.71,-.34),(2.35,-.787)]),s*.88,.68,pearl,.12)
        if k==6:
            plate('Diamond film • tapered flat',pairs([(1,1.13),(4,1.03),(7,.69),(15.83,.27),(17.64,.119),(17.8,-.18),(15.4,-.345),(5,-.78),(2,-1.13)]),0,1.28,cathode,.12)
            plate('Diamond film • grip land',pairs([(4,-.38),(15,.016),(17.51,-.15),(16.82,-.31),(5,-.799)]),0,1.33,jawpad,.06)
        if k==8:
            plate('Needle holder • rolled nose',pairs([(1,1.04),(4.29,1.3),(9.73,1.19),(11.1,.97),(11.62,.46),(11.684,-.44),(11.45,-.737),(4.24,-.796),(2,-1.27)]),0,2.49,pearl,.195)
            plate('Inset carbide pad',pairs([(4.17,-.44),(11.34,-.539),(11.38,-1.029),(4.19,-1.039)]),0,2.35,jawpad,.079)
            for i in range(12):
                t=4.66+i*.535
                for j in [-1,1]:
                    tube('Diamond knurl',[(x-t+.21,s*(t*a-1.08),-1.07*j),(x-t-.08,s*(t*a-1.07),0),(x-t-.365,s*(t*a-1.02),1.069*j)],.07,blade_m,2,6)
for _i in range(1,(3 if proof else 9)):
    trio(_i,0)
    jaw10(_i,wrist(_i))
    if proof:band('Fitting • temporary',-242.1,-217,4.03,copper if _i==1 else ebony,.19,42)



