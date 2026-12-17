def macro_studio():
    folder=out/'Details10';folder.mkdir(exist_ok=True)
    sc=scene
    sc.world=bpy.data.worlds.new('North studio')
    sc.world.color=(.146,.142,.15)
    sc.render.engine='CYCLES';sc.cycles.samples=7 if proof else 18;sc.cycles.use_denoising=True
    sc.render.resolution_x=1060 if proof else 1856;sc.render.resolution_y=541 if proof else 958
    sc.render.resolution_percentage=100;sc.render.image_settings.file_format='PNG'
    sc.view_settings.view_transform='AgX';sc.view_settings.look='AgX - Medium High Contrast'
    sc.render.threads_mode='FIXED';sc.render.threads=10
    for m in materials.values():
        if m['reflectivity']<.74: continue
        tree=m.node_tree;n=tree.nodes
        b=next(o for o in n if o.type=='BSDF_PRINCIPLED')
        co=n.new('ShaderNodeTexCoord');mul=n.new('ShaderNodeVectorMath');mul.operation='MULTIPLY'
        mul.inputs[1].default_value=(7300,24600,24600)
        noise=n.new('ShaderNodeTexNoise');noise.inputs['Scale'].default_value=1.;noise.inputs['Detail'].default_value=2.8
        bump=n.new('ShaderNodeBump');bump.inputs['Strength'].default_value=.395;bump.inputs['Distance'].default_value=.0000095
        for a,c in [(co.outputs['Object'],mul.inputs[0]),(mul.outputs[0],noise.inputs[0]),(noise.outputs[0],bump.inputs['Height']),(bump.outputs[0],b.inputs['Normal'])]:tree.links.new(a,c)
    for g in groups.values():g.hide_render=True
    center=Vector((-.255,0,0))
    def studio(n,data,p):
        o=bpy.data.objects.new(n,data);sc.collection.objects.link(o)
        o.location=center+Vector(p);o.rotation_euler=Vector(p).to_track_quat('Z','Y').to_euler()
        return o
    for p,e,w,h in [((-.023,.043,.047),.046,.096,.018),((.009,-.046,.031),.019,.09,.008),((.042,.006,.027),.021,.012,.045),((-.028,.005,.07),.014,.047,.062),((.002,.033,-.017),.031,.105,.017)]:
        l=bpy.data.lights.new('Strip','AREA');l.shape='RECTANGLE';l.size=w;l.size_y=h;l.energy=e
        studio('Softbox',l,p)
    bg=mat('Neutral paper',0xb2b3bc,0,.83)
    o=block('Background',(-255,0,-26),(410,330,1),bg,0)
    sc.collection.objects.link(o);cur.objects.unlink(o)
    cam=bpy.data.cameras.new('Detail lens');cam.type='ORTHO';cam.clip_start=.0001;cam.ortho_scale=.031
    sc.camera=studio('Lens',cam,(0,0,.05))
    for k in (1,2):
        for name,g in groups.items():g.hide_render=(name not in ['tri%02dA'%k,'tri%02dB'%k])
        pos=Vector((0,-.003 if k==1 else -.018,.058))
        sc.camera.location=center+pos;sc.camera.rotation_euler=pos.to_track_quat('Z','Y').to_euler()
        sc.render.filepath=str(folder/(('test' if proof else 'w')+str(k)+'.png'))
        bpy.ops.render.render(write_still=True)
    for g in groups.values():g.hide_render=False
macro_studio()

