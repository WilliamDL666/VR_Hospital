using System;
using UnityEngine;
using UnityEngine.UI;
using static LabAssets;
using static PanelUI;

public sealed partial class NursingLab {
    // The bedside unit and its large touch view are the same 3D object. Both
    // input paths address its local controls, including the rocker and D-pad.
    const int PendantLayer=25,KeyBlue=0x064983;
    static readonly Rect ConsoleRect=new Rect(152,121,976,488);
    static readonly Rect RemoteRect=new Rect(28,152,390,468);
    static readonly Rect FieldRect=new Rect(444,111,809,477);
    readonly Mesh[] aimRings=new Mesh[2];
    readonly Material[] screens=new Material[3];
    Camera pendantCamera;
    RenderTexture pendantView,fieldView;
    readonly Transform[] modeFaces=new Transform[3];
    Transform pendant,panelFace,pad,rocker,redKey,powerKey,panelMask;
    Renderer padLamp,modeLamp;
    TextMesh lcdStatus;
    RectTransform remoteLayer;
    Text statusCaption;
    int machineMode=2;
    bool remoteOn=true;
    static readonly string[] blueCommands={"DEPLOY FOR\nDRAPING","STOW","ENABLE\nJOYSTICKS"};
    static readonly string[] blueModes={"铺单位","收拢位","手控"};
    static readonly string[] blueSides={"PATIENT RIGHT","PATIENT LEGS","PATIENT LEFT"};
    static Vector3 LcdTop(int i)=>V(.099f+.142f*i,.157f,-.006f);
    static Vector3 LcdBottom(int i,int count)=>V((i-.5f*(count-1))*.267f,-.141f,-.006f);
    Vector3 LcdOption(int i)=>Task.kind=="region"?V(-.302f,.109f-i*.043f,-.006f):LcdBottom(i,Task.opts.Length);
    void ClosePendant(){
        if(lightPaint)Destroy(lightPaint);
        if(pendantCamera)pendantCamera.targetTexture=null;
        if(fieldView){fieldView.Release();Destroy(fieldView);}
        if(pendantView){pendantView.Release();Destroy(pendantView);}
        foreach(var m in aimRings)if(m)Destroy(m);
        foreach(var m in screens)if(m){Destroy(m.mainTexture);Destroy(m);}
    }

    // Local, illustrative blue display artwork. No photograph or network
    // texture is needed in the player. The three static backgrounds are cached.
    Material LcdBackdrop(int pageId){
        if(screens[pageId])return screens[pageId];
        const int w=640,h=320;
        var colors=new Color32[w*h];
        for(int y=0;y<h;y++)for(int x=0;x<w;x++){
            float dx=(x-310)/318f,dy=(y-164)/161f;
            float v=Mathf.Clamp01(1-dx*dx-dy*dy);
            float g=pageId==2?.91f:.45f;
            colors[y*w+x]=new Color32((byte)(2+v*3),(byte)(16+v*77*g),(byte)(42+v*169*g),255);
        }
        void Glow(float x,float y,float rx,float ry,float tone){
            int ax=Mathf.Max(0,(int)(x-rx)),bx=Mathf.Min(w-1,(int)(x+rx));
            int ay=Mathf.Max(0,(int)(y-ry)),by=Mathf.Min(h-1,(int)(y+ry));
            for(int j=ay;j<=by;j++)for(int i=ax;i<=bx;i++){
                float u=(i-x)/rx,v=(j-y)/ry;
                float level=1-u*u-v*v;
                if(level<=0)continue;
                level*=tone;
                int k=j*w+i;
                var c=colors[k];
                colors[k]=new Color32((byte)Mathf.Min(255,c.r+level*42),(byte)Mathf.Min(255,c.g+level*91),
                    (byte)Mathf.Min(255,c.b+level*122),255);
            }
        }
        void Trace(float x,float y,float tx,float ty,float radius,float brightness){
            int n=Mathf.Max(1,Mathf.CeilToInt(Vector2.Distance(new Vector2(x,y),new Vector2(tx,ty))/radius*1.3f));
            for(int i=0;i<=n;i++)Glow(Mathf.Lerp(x,tx,i/(float)n),Mathf.Lerp(y,ty,i/(float)n),radius,radius,brightness);
        }
        if(pageId==0){
            Glow(332,176,125,161,.5f);
            for(int sign=-1;sign<=1;sign+=2){
                float X(float x)=>332+sign*x;
                Trace(X(11),240,X(93),229,8,.41f);Trace(X(93),229,X(132),88,24,.36f);
                Trace(X(132),88,X(144),18,16,.32f);Trace(X(87),221,X(70),115,7,.42f);
                Trace(X(70),115,X(84),24,8,.37f);
                Glow(X(50),187,47,66,.36f);
                for(int i=0;i<9;i++){
                    float y=234-11*i,r=41+29*Mathf.Sin((i+1)*.3f);
                    Trace(X(2),y,X(r*.76f),y-5,2.3f,.37f);
                    Trace(X(r*.76f),y-5,X(r),y-15,2.3f,.35f);
                    Trace(X(r),y-15,X(r*.48f),y-27,2f,.21f);
                }
                Glow(X(24),115,15,24,.67f);
                Trace(X(5),46,X(60),72,12,.53f);Trace(X(60),72,X(67),41,9,.45f);
            }
            for(int i=0;i<19;i++)Glow(332,69+10*i,13,6,.75f);
            Glow(345,183,28,28,1.65f);Glow(332,256,22,22,.6f);
        }else if(pageId==1){
            Glow(113,146,35,31,1.32f);Glow(114,154,28,22,.92f);
            Glow(241,150,124,44,.82f);
            Trace(132,148,179,157,15,.61f);Trace(152,163,249,179,9,.76f);
            Trace(146,129,249,117,8,.5f);Trace(243,117,358,129,8,.42f);
            Trace(167,149,271,125,13,.64f);Trace(271,125,354,127,9,.64f);
            for(int i=0;i<2;i++){
                float y=145+19*i;
                Trace(323,y,458,y+1,20,.5f);Trace(458,y+1,550,y-4,13,.48f);
                Trace(550,y-4,567,y+12,8,.87f);Glow(323,y,34,23,.65f);
            }
            Trace(50,99,590,99,2,.53f);
        }else{
            for(int s=-1;s<=1;s+=2){
                float x=317+s*63;
                Trace(317,218,x,218,7,.95f);Trace(x,218,x,122,6,.86f);
                Trace(x,122,317+s*30,80,6,.72f);Trace(317+s*30,80,317,80,6,.61f);
                Glow(317+s*41,128,10,10,2f);
            }
            Glow(317,187,46,27,1.3f);Glow(317,139,25,21,3.1f);Glow(317,99,14,11,2.65f);
        }
        var tex=new Texture2D(w,h,TextureFormat.RGBA32,true){name="Local blue display",wrapMode=TextureWrapMode.Clamp};
        tex.SetPixels32(colors);tex.Apply(true,true);
        return screens[pageId]=new Material(Resources.Load<Shader>("Lab")){mainTexture=tex};
    }

    Transform LitKey(Vector3 pos,Vector3 size,string text,bool selected=false){
        var key=Node("Touch "+text,panelFace,pos);
        assets.Shape(key,default,size,selected?Mint:0x5189BC);
        assets.Shape(key,V(0,0,-.002f),size-V(.005f,.005f,0),selected?0x087F99:KeyBlue);
        SurfaceLabel(key,V(0,0,-.004f),text,size.x-.012f,Mathf.Min(size.y*.64f,.022f),White);
        return key;
    }
    void DrawBlueScreen(){
        bool region=Task.kind=="region",side=Task.kind=="side",config=region||side;
        int mode=region?0:side?1:2;
        panelFace=Node("Touch surface",pendant,V(0,.303f,-.052f));panelFace.localScale=Vector3.one*.675f;
        var glass=assets.Shape(panelFace,default,V(1,.50f,1),White,PrimitiveType.Quad);
        glass.GetComponent<MeshRenderer>().sharedMaterial=LcdBackdrop(mode);
        SurfaceLabel(panelFace,V(-.267f,.184f,-.006f),region?"SELECT   ANATOMY":side?"SELECT   APPROACH":"PRESS AND HOLD TO ENABLE",.414f,config?.035f:.026f,White);
        for(int i=0;i<3;i++)modeFaces[i]=LitKey(LcdTop(i),V(.138f,.102f,.003f),blueCommands[i],i==machineMode);
        if(config){
            for(int j=0;j<Task.opts.Length;j++){
                string label=Task.opts[j].Split('·')[0].Trim();
                LitKey(LcdOption(j),V(region?.303f:.254f,region?.041f:.049f,.003f),label,step==2&&part==j+1);
            }
        }
        if(!region) LitKey(V(-.29f,.107f,-.006f),V(.226f,.043f,.003f),side?"PATIENT":Renal?"RENAL":"PELVIC",!side);
        if(!config){
            for(int j=0;j<3;j++)LitKey(LcdBottom(j,3),V(.254f,.045f,.003f),blueSides[j],j==(Renal?0:1));
        }
        assets.Shape(panelFace,V(0,-.175f,-.004f),V(.923f,.003f,.003f),0x367AAF);
        modeLamp=assets.Shape(panelFace,V(-.434f,-.209f,-.006f),V(.021f,.021f,.003f),Mint).GetComponent<Renderer>();
        var textNode=Node("Operating status",panelFace);
        string status=step==2&&config?"确认   "+Task.opts[part-1]:config?"选择设置   /   "+blueModes[machineMode]:
            Task.kind=="park"?(step==0?"握住移动把手":step==1?"正在移动":"等待制动"):"移动十字光标";
        SurfaceLabel(textNode,V(0,-.209f,-.006f),status,.781f,.032f,Mint);
        lcdStatus=textNode.GetComponentInChildren<TextMesh>();
        panelMask=assets.Shape(panelFace,V(0,0,-.022f),V(1,.5f,.003f),0x08101B);
        panelMask.gameObject.SetActive(!remoteOn);
    }

    void MountPendant(Transform root,Vector3 position,float size,float tilt){
        pendant=Node("平台车手控器",root,position);
        pendant.localScale=Vector3.one*size;
        pendant.localRotation=Quaternion.Euler(tilt,0,0);
        // The physical buttons preserve independent pivots in the A09 Blender file.
        CabinetPanel("vi9Pendant",pendant,Vector3.zero,5);
        DrawBlueScreen();
        pad=CabinetPanel("vi9Pad",pendant,V(0,-.078f,-.044f),5);
        padLamp=assets.Shape(pad,V(0,0,-.029f),V(.021f,.021f,.006f),0x669DAF,PrimitiveType.Sphere).GetComponent<Renderer>();
        redKey=CabinetPanel("vi9Red",pendant,V(-.274f,-.207f,-.041f),5);
        powerKey=CabinetPanel("vi9Power",pendant,V(.274f,-.217f,-.038f),5);
        rocker=CabinetPanel("vi9Zoom",pendant,V(0,-.323f,-.061f),5);
        foreach(var t in pendant.GetComponentsInChildren<Transform>(true))t.gameObject.layer=PendantLayer;
    }
    void LcdFeedback(string status,int tint=Mint){
        if(!lcdStatus)return;
        lcdStatus.text=status;lcdStatus.color=Tint(tint);
        modeLamp.sharedMaterial=assets.Swatch(tint);
        panelDirty=true;
    }

    bool panelDirty;
    void ShowPendantView(bool fullUnit){
        if(!pendantCamera){
            pendantCamera=Node("Controller detail",transform).gameObject.AddComponent<Camera>();
            pendantCamera.enabled=false;pendantCamera.stereoTargetEye=StereoTargetEyeMask.None;
            pendantCamera.clearFlags=CameraClearFlags.SolidColor;pendantCamera.backgroundColor=Color.clear;
            pendantCamera.nearClipPlane=.005f;pendantCamera.farClipPlane=1.2f;pendantCamera.orthographic=true;
            pendantCamera.allowHDR=false;pendantCamera.cullingMask=1<<PendantLayer;
        }
        int w=fullUnit?640:1280,h=fullUnit?768:640;
        if(!pendantView||pendantView.width!=w){
            if(pendantView){pendantCamera.targetTexture=null;pendantView.Release();Destroy(pendantView);}
            pendantView=new RenderTexture(w,h,24,RenderTextureFormat.ARGB32){antiAliasing=2,name="Blue display"};
            pendantView.Create();pendantCamera.targetTexture=pendantView;
        }
        Transform surface=fullUnit?pendant:panelFace;
        pendantCamera.orthographicSize=surface.lossyScale.y*(fullUnit?.6f:.25f);
        pendantCamera.aspect=(float)w/h;
        pendantCamera.transform.SetPositionAndRotation(surface.position-surface.forward*.54f,surface.rotation);
        bool hidden=!pendant.gameObject.activeSelf;
        if(hidden)pendant.gameObject.SetActive(true);
        try{Canvas.ForceUpdateCanvases();pendantCamera.Render();panelDirty=false;}
        finally{if(hidden)pendant.gameObject.SetActive(false);}
    }
    void PendantCommand(int which){
        if(!remoteOn){Pop("请先打开电源",true);return;}
        machineMode=which;
        string result=blueModes[which];
        Sound(2);LogStep("手控器   /   "+result);
        if(Task.kind=="laser"){
            for(int i=0;i<3;i++){
                modeFaces[i].GetChild(0).GetComponent<Renderer>().sharedMaterial=assets.Swatch(i==machineMode?Mint:0x5189BC);
                modeFaces[i].GetChild(1).GetComponent<Renderer>().sharedMaterial=assets.Swatch(i==machineMode?0x087F99:KeyBlue);
            }
            LcdFeedback(which==2?"手控已启用":result+"   定位暂停",which==2?Mint:Amber);
        }else{
            Rebuild();Pop(result+"   已选择");
        }
    }
    void PlatformScreen(){
        bool region=Task.kind=="region";
        if(step==0){remoteOn=true;machineMode=2;}
        PlaceRenalCart(false);
        var p=RenalConsole;
        Block(p+V(0,-.192f,.424f),V(.116f,.113f,.79f),MetalShade);
        Block(p+V(0,-.192f,.182f),V(.149f,.142f,.302f),Alloy);
        MountPendant(stations,p-V(0,.166f,0),.58f,6);
        var centre=panelFace.position;
        if(step==0){
            objective=region?"走近平台车，打开蓝屏区域设置":"打开蓝屏，设置本例的入路";
            Add("打开平台车触屏",centre,()=>{step=1;Rebuild();},true,.247f,1.64f);
            return;
        }
        if(step==1){
            if(player.locked)player.SetLock(false);
            objective=Task.prompt;
            ShowPendantView(false);
            var view=ConsoleRect;
            ui.Panel(view.x-10,view.y-10,view.width+20,view.height+20,0x252D38,1);
            ui.Picture(pendantView,view.x,view.y,view.width,view.height);
            void Link(Vector3 local,float w,float h,Action press){
                ui.Link(view.x+(.5f+local.x-w*.5f)*view.width,view.center.y-(local.y+h*.5f)*view.width,w*view.width,h*view.width,press);
            }
            ui.StartChoices(Task.opts.Length);
            for(int j=0;j<Task.opts.Length;j++){
                int i=j;
                void Pick(){part=i+1;step=2;Sound(1);Rebuild();}
                Link(LcdOption(i),region?.302f:.253f,region?.043f:.055f,Pick);
            }
            for(int j=0;j<3;j++){
                int i=j;Link(LcdTop(i),.139f,.102f,()=>PendantCommand(i));
            }
            if(!region)Link(V(-.29f,.107f,0),.226f,.043f,()=>{
                LcdFeedback(Renal?"RENAL    /    右肾部分切除术":"PELVIC    /    前列腺癌根治术");
                ShowPendantView(false);Sound(1);
            });
            return;
        }
        objective="已选 "+Task.opts[part-1]+"   按住手控器中央确认";
        Add("应用设置",pad.position,()=>{
            LogStep("平台车触屏   /   "+Task.opts[part-1]);
            if(part-1!=Task.answer[0]){
                step=1;part=0;Rebuild();Error("本病例的设置不符，请重新选择");return;
            }
            Sound(2);Finish();
        },true,.109f,1.64f,.32f);
        void Change(){part=0;step=1;Rebuild();}
        Add("重新设置",centre,Change,false,.118f,1.7f);
        Add("取消当前选择",redKey.position,Change,false,.055f,1.7f);
        ui.Button("重新设置",926,140,244,49,Change,Ink,18);
    }

    // The projected cross follows the very same game surface as the visible port
    // bases. The two case targets are illustrative marks, not patient measurements.
    static readonly Vector2 InitialAim=new Vector2(-3,4);
    Vector2 beamSteps;
    Vector3 laserTarget;
    const float StepPitch=.021f;
    LineRenderer beamX,beamZ,leftRay;
    int lastKey,fieldZoom;
    bool fireFromPad,fieldDirty,dragField;
    float repeatAt,buttonUntil;
    Material lightPaint;
    string LaserHint=>player.vr?"用手控器四向键调准绿十字，按住中央确认。也可左手对准圆盘、右手瞄准目标，双扳机保持 0.6 秒。":
        "点击四向盘或用 I J K L 移动    也可拖动绿十字    对准后按住圆盘中心或 Q + E 0.6 秒";
    bool BeamEnabled=>remoteOn&&machineMode==2;
    bool BeamCentred=>BeamEnabled&&beamSteps.sqrMagnitude<.001f;
    Vector3 SurfacePoint(float x,float z)=>V(x,FieldSurface(x,z)+.007f,z);
    // A two-tone annulus with a conforming underside. Both the overhead
    // camera and the eye-level view see one complete stationary mark.
    void DrawLaserTarget(){
        const int n=64;
        int id=Renal?1:0;
        if(!aimRings[id]){
            var vertices=new Vector3[n*6];
            var colors=new Color32[n*6];
            var triangles=new int[n*3*6];
            float[] edge={.013f,.0146f,.0173f,.019f};
            for(int band=0;band<3;band++)for(int i=0;i<n;i++){
                int a=(band*n+i)*2,b=(band*n+(i+1)%n)*2;
                float ang=Mathf.PI*2*i/n;
                for(int k=0;k<2;k++){
                    float r=edge[band+k];
                    vertices[a+k]=SurfacePoint(laserTarget.x+r*Mathf.Cos(ang),laserTarget.z+r*Mathf.Sin(ang))-Vector3.up*.001f;
                    colors[a+k]=Tint(band==1?White:0x0B2031);
                }
                int t=a*3;
                triangles[t]=a;triangles[t+1]=b;triangles[t+2]=a+1;
                triangles[t+3]=b;triangles[t+4]=b+1;triangles[t+5]=a+1;
            }
            aimRings[id]=new Mesh{name="Alignment marker",vertices=vertices,triangles=triangles,colors32=colors};
            aimRings[id].RecalculateNormals();
        }
        if(!lightPaint)lightPaint=new Material(Resources.Load<Shader>("Lab"));
        var mark=Node("腹部目标圆标",stations);
        mark.gameObject.AddComponent<MeshFilter>().sharedMesh=aimRings[id];
        mark.gameObject.AddComponent<MeshRenderer>().sharedMaterial=lightPaint;
    }
    LineRenderer BeamLine(string name,int tint,float thickness,int count){
        var line=Node(name,stations).gameObject.AddComponent<LineRenderer>();
        if(!lightPaint)lightPaint=new Material(Resources.Load<Shader>("Lab"));
        line.sharedMaterial=lightPaint;
        line.useWorldSpace=true;line.startWidth=line.endWidth=thickness;
        line.startColor=line.endColor=Tint(tint);line.positionCount=count;
        line.numCapVertices=3;line.numCornerVertices=2;
        line.shadowCastingMode=UnityEngine.Rendering.ShadowCastingMode.Off;
        return line;
    }
    void ProjectCross(){
        if(!beamX)return;
        float x=laserTarget.x+beamSteps.x*StepPitch,z=laserTarget.z+beamSteps.y*StepPitch;
        beamX.enabled=beamZ.enabled=BeamEnabled;
        for(int i=0;i<31;i++){
            float u=(i-15)/15f;
            beamX.SetPosition(i,SurfacePoint(Mathf.Clamp(x+u*.171f,-.221f,.221f),z));
            beamZ.SetPosition(i,SurfacePoint(x,Mathf.Clamp(z+u*.151f,FieldCentreZ-.149f,FieldCentreZ+.149f)));
        }
        int tint=BeamCentred?0x58FF77:0xADFF38;
        beamX.startColor=beamX.endColor=beamZ.startColor=beamZ.endColor=Tint(tint);
        padLamp.sharedMaterial=assets.Swatch(BeamCentred?Mint:Amber);
        string state=!remoteOn?"电源关闭":!BeamEnabled?blueModes[machineMode]+"   定位暂停":
            BeamCentred?"已对准   按住圆心确认":"调整十字激光";
        if(statusCaption)statusCaption.text=state;
        LcdFeedback(state,BeamCentred?Mint:Amber);
        fieldDirty=true;
    }
    void BeamPosition(Vector2 delta){
        float x=Mathf.Clamp(Mathf.Round(delta.x),-6,5);
        float y=Mathf.Clamp(Mathf.Round(delta.y),-3,7);
        if(beamSteps==new Vector2(x,y))return;
        beamSteps=new Vector2(x,y);
        ProjectCross();
    }
    void FieldFrame(){
        if(player.vr||!closeCamera)return;
        var aim=V(0,FieldSurface(0,FieldCentreZ),FieldCentreZ);
        closeCamera.transform.position=aim+V(.004f,.472f,-.093f);
        closeCamera.transform.LookAt(aim,Vector3.forward);
        closeCamera.orthographicSize=.246f-.035f*fieldZoom;
        closeCamera.aspect=FieldRect.width/FieldRect.height;
        if(!fieldView){
            fieldView=new RenderTexture(1216,716,24,RenderTextureFormat.ARGB32){antiAliasing=2,name="Abdominal field"};
            fieldView.Create();
        }
        float oldNear=closeCamera.nearClipPlane;
        closeCamera.nearClipPlane=.248f;
        closeCamera.targetTexture=fieldView;
        try{closeCamera.Render();}
        finally{closeCamera.targetTexture=closeView;closeCamera.nearClipPlane=oldNear;}
        fieldDirty=false;
    }
    void OverlayImage(Texture texture,Rect area){
        var go=new GameObject("Live detail",typeof(RectTransform),typeof(RawImage));go.layer=ScreenLayer;
        var r=(RectTransform)go.transform;
        r.SetParent(remoteLayer,false);
        r.anchorMin=r.anchorMax=r.pivot=new Vector2(0,1);
        r.anchoredPosition=new Vector2(area.x,-area.y);
        r.sizeDelta=area.size;
        var image=go.GetComponent<RawImage>();
        image.texture=texture;image.material=remoteLayer.GetComponent<Image>().material;image.raycastTarget=false;
    }
    void Alignment(){
        PlaceRenalCart(true);
        objective="十字激光定位   移动绿十字对准腹部圆标，按住确认";
        if(!skipCue){beamSteps=InitialAim;fieldZoom=0;remoteOn=true;machineMode=2;}
        dragField=fireFromPad=false;lastKey=-1;buttonUntil=0;
        remoteLayer=null;statusCaption=null;leftRay=null;
        var at=V(-.552f,1.363f,-1.295f);
        MountPendant(stations,at,.344f,23);
        Block(at+V(.027f,-.243f,.056f),V(.048f,.425f,.049f),Alloy);
        Block(at+V(.049f,-.435f,.057f),V(.183f,.077f,.106f),MetalShade);
        if(player.vr)leftRay=BeamLine("Left pointing ray",Amber,.004f,2);
        var first=PortHead(0);var last=PortHead(PortCount-1);
        var between=Vector3.Lerp(first,last,Renal?.674f:.5f);
        laserTarget=SurfacePoint(between.x,FieldCentreZ-.081f);
        DrawLaserTarget();
        beamX=BeamLine("Crosshair horizontal",Mint,.0037f,31);
        beamZ=BeamLine("Crosshair vertical",Mint,.0037f,31);
        ProjectCross();
        Add("腹部十字定位",laserTarget,()=>{
            if(!BeamCentred){Error("尚未对准，请检查绿十字与目标圆标");return;}
            LogStep("腹部十字定位   对准并保持");Sound(2);Finish();
        },true,.047f,1.74f,.6f);
        if(!player.vr){
            if(player.locked)player.SetLock(false);
            SetLens();FieldFrame();ShowPendantView(true);
            remoteLayer=ui.Box(0,0,1280,720,Night,0).rectTransform;
            ui.Round(FieldRect.x-5,FieldRect.y-5,FieldRect.width+10,FieldRect.height+10,Night,.94f,remoteLayer,7);
            OverlayImage(fieldView,FieldRect);OverlayImage(pendantView,RemoteRect);
            ui.Round(461,127,196,37,Night,.9f,remoteLayer,6);
            ui.Label("术野近景    /    "+(Renal?"肾部分切":"前列腺"),462,127,194,37,16,Mint,true,Mid,remoteLayer);
            ui.Round(958,535,280,40,Night,.92f,remoteLayer,6);
            statusCaption=ui.Label(lcdStatus.text,965,535,266,40,17,White,true,Mid,remoteLayer);
            remoteLayer.gameObject.SetActive(CanOperate(Best));
            pendant.gameObject.SetActive(!remoteLayer.gameObject.activeSelf);
        }
    }
    bool DualAligned(){
        if(!BeamCentred)return false;
        if(fireFromPad)return player.vr?player.held:player.rightHeld;
        if(!player.leftHeld||!player.rightHeld)return false;
        if(!player.vr)return true;
        if(!player.tracked[0]||!player.tracked[1])return false;
        var ray=player.HandRay(0);
        float d=Vector3.Dot(pad.position-ray.origin,ray.direction);
        return d>0&&(ray.GetPoint(d)-pad.position).sqrMagnitude<.009f;
    }

    void UpdateAlignment(){
        if(!pendant||!beamX)return;
        if(remoteLayer){
            bool visible=CanOperate(Best)&&!travel&&!FloorWalking&&!player.locked;
            if(remoteLayer.gameObject.activeSelf!=visible){
                remoteLayer.gameObject.SetActive(visible);
                pendant.gameObject.SetActive(!visible);
                panelDirty=fieldDirty=true;
            }
            if(visible&&fieldDirty)FieldFrame();
            if(visible&&panelDirty)ShowPendantView(true);
        }
        if(leftRay){
            leftRay.enabled=player.tracked[0];
            if(leftRay.enabled){
                var ray=player.HandRay(0);
                leftRay.SetPosition(0,ray.GetPoint(.046f));
                leftRay.SetPosition(1,ray.GetPoint(Mathf.Clamp(Vector3.Distance(ray.origin,pad.position),.12f,2.5f)));
            }
        }
        if(buttonUntil>0&&Time.unscaledTime>buttonUntil){
            buttonUntil=0;panelDirty=true;
            pad.localRotation=rocker.localRotation=Quaternion.identity;
            pad.localPosition=V(0,-.078f,-.044f);redKey.localPosition=V(-.274f,-.207f,-.041f);
            powerKey.localPosition=V(.274f,-.217f,-.038f);
        }
    }
    const int LeftPad=0,RightPad=1,UpPad=2,DownPad=3,CenterPad=4,ResetPad=5,PowerPad=6,ZoomIn=7,ZoomOut=8;
    void MovePad(int which){
        if(which==PowerPad){
            remoteOn=!remoteOn;
            powerKey.localPosition+=Vector3.forward*.009f;panelMask.gameObject.SetActive(!remoteOn);
            if(remoteOn)machineMode=2;
            ProjectCross();LogStep(remoteOn?"手控器开机":"手控器关机");
        }else if(!remoteOn){Pop("请先打开手控器电源",true);return;}
        else if(which==ResetPad){
            redKey.localPosition+=Vector3.forward*.009f;
            machineMode=2;fieldZoom=0;beamSteps=InitialAim;
            ProjectCross();LogStep("复位十字定位");
        }else if(which==ZoomIn||which==ZoomOut){
            int sign=which==ZoomIn?1:-1;
            fieldZoom=Mathf.Clamp(fieldZoom+sign,-1,2);
            rocker.localRotation=Quaternion.Euler(18*sign,0,0);
            fieldDirty=true;LcdFeedback("视野   "+(fieldZoom+2)+" / 4");
        }else if(which>=10&&which<13){
            PendantCommand(which-10);ProjectCross();
        }else if(which==16){
            string site=Renal?"RENAL    /    肾脏":"PELVIC    /    盆腔";
            LcdFeedback(site);Pop("当前区域    "+site);
        }else if(which>=13){
            bool consistent=which-13==(Renal?0:1);
            LcdFeedback(consistent?"入路已核对":"入路与病例不符",consistent?Mint:Amber);
            Pop(consistent?"入路与本例一致":"入路已锁定，请核对患者设置",!consistent);
        }else if(!BeamEnabled){Pop("选择 ENABLE JOYSTICKS 恢复手控",true);return;}
        else if(which<CenterPad){
            Vector2 delta=which==LeftPad?Vector2.left:which==RightPad?Vector2.right:which==UpPad?Vector2.up:Vector2.down;
            BeamPosition(beamSteps+delta);pad.localRotation=Quaternion.Euler(10*delta.y,-10*delta.x,0);
        }else{
            pad.localPosition=V(0,-.078f,-.033f);
            if(!BeamCentred)Pop("尚未对准，请用四向键移动绿十字",true);
        }
        buttonUntil=Time.unscaledTime+.15f;panelDirty=true;
        Sound(1,.5f);player.Vibrate();
    }
    int PendantKey(Vector2 point){
        float x=point.x,y=point.y;
        var v=point-new Vector2(0,-.078f);
        if(v.magnitude<=.116f){
            if(v.magnitude<.036f)return CenterPad;
            return Mathf.Abs(v.x)>Mathf.Abs(v.y)?(v.x<0?LeftPad:RightPad):(v.y>0?UpPad:DownPad);
        }
        if(Vector2.Distance(point,new Vector2(-.274f,-.207f))<.081f)return ResetPad;
        if(Vector2.Distance(point,new Vector2(.274f,-.217f))<.081f)return PowerPad;
        if(Mathf.Abs(x)<.095f&&Mathf.Abs(y+.323f)<.066f)return y>-.323f?ZoomIn:ZoomOut;
        var screen=(point-new Vector2(0,.303f))/.675f;
        if(Mathf.Abs(screen.x+.29f)<.113f&&Mathf.Abs(screen.y-.107f)<.042f)return 16;
        for(int i=0;i<3;i++){
            var d=screen-(Vector2)LcdTop(i);
            if(Mathf.Abs(d.x)<.071f&&Mathf.Abs(d.y)<.068f)return 10+i;
            d=screen-(Vector2)LcdBottom(i,3);
            if(Mathf.Abs(d.x)<.133f&&Mathf.Abs(d.y)<.046f)return 13+i;
        }
        return -1;
    }
    bool AimFromRay(Ray ray){
        if(ray.direction.y>-.025f)return false;
        float y=laserTarget.y;
        Vector3 hit=laserTarget;
        for(int i=0;i<4;i++){
            float depth=(y-ray.origin.y)/ray.direction.y;
            if(depth<0)return false;
            hit=ray.GetPoint(depth);
            if(Mathf.Abs(hit.x)>.255f||Mathf.Abs(hit.z-FieldCentreZ)>.191f)return false;
            y=FieldSurface(hit.x,hit.z);
        }
        BeamPosition(new Vector2(hit.x-laserTarget.x,hit.z-laserTarget.z)/StepPitch);
        return true;
    }

    void LaserInput(ref Spot hit,ref bool uiHit,ref float length){
        fireFromPad=false;
        if(!pendant||!CanOperate(Best)||travel||FloorWalking||busy||uiHit)return;
        bool view=remoteLayer&&remoteLayer.gameObject.activeSelf;
        bool overView=view&&FieldRect.Contains(ui.pointer);
        bool overUnit=view&&RemoteRect.Contains(ui.pointer);
        int key=-1;
        if(overUnit){
            var uv=ui.pointer-RemoteRect.center;
            key=PendantKey(new Vector2(uv.x,-uv.y)/RemoteRect.width);
        }else if(!view){
            var face=new Plane(-pad.forward,pad.position);
            if(face.Raycast(player.aim,out var distance)&&distance<1.95f){
                Vector3 local=pendant.InverseTransformPoint(player.aim.GetPoint(distance));
                if(Mathf.Abs(local.x)<.49f&&Mathf.Abs(local.y)<.58f){
                    key=PendantKey(local);overUnit=true;
                    ui.rayLength=length=distance;
                }
            }
        }
        bool desktop=!player.vr;
        bool press=player.vr?player.held:player.rightHeld;
        if(desktop){
            int keyboard=LabInput.GetKey(KeyCode.J)?LeftPad:LabInput.GetKey(KeyCode.L)?RightPad:
                LabInput.GetKey(KeyCode.I)?UpPad:LabInput.GetKey(KeyCode.K)?DownPad:-1;
            if(keyboard>=0){key=keyboard;press=true;overUnit=true;overView=false;}
        }
        bool both=player.leftHeld&&player.rightHeld;
        if(!press){lastKey=-1;dragField=false;}
        if(overUnit&&!both){
            uiHit=true;
            if(key>=0&&press&&!requireRelease){
                bool first=key!=lastKey;
                if(first||key<CenterPad&&Time.unscaledTime>=repeatAt){
                    MovePad(key);repeatAt=Time.unscaledTime+(first?.34f:.112f);
                }
                lastKey=key;
                if(key==CenterPad&&BeamCentred){
                    uiHit=false;hit=Best;fireFromPad=true;
                }
            }
            return;
        }
        if(overView){
            uiHit=true;
            if(!BeamEnabled)return;
            if(player.down&&!requireRelease)dragField=true;
            var uv=ui.pointer-FieldRect.min;
            var ray=closeCamera.ViewportPointToRay(V(uv.x/FieldRect.width,1-uv.y/FieldRect.height,0));
            if(press&&dragField&&!both&&AimFromRay(ray)&&BeamCentred){
                fireFromPad=true;uiHit=false;hit=Best;
            }
        }
        // The original two-hand path remains available in the room. On a
        // desktop the held Q+E shortcut confirms the current controller pose.
        if(both&&BeamEnabled){
            if(player.vr&&hit==Best)BeamPosition(Vector2.zero);
            if(BeamCentred&&(!player.vr||hit==Best)){uiHit=false;hit=Best;}
        }
    }
#if !UNITY_ANDROID
    // The existing CaseChecks desktop input fixture owns and releases this mouse.
    System.Collections.IEnumerator CheckPendantInputs(){
        var mouse=LabInput.replayMouse;
        void Check(bool passed,string phase){
            if(!passed)throw new InvalidOperationException("Pendant input "+phase+"  pointer "+ui.pointer+" steps "+beamSteps+" kind "+Task?.kind+" step "+step);
        }
        System.Collections.IEnumerator Act(Vector2 at,bool down){
            var pixel=new Vector2(Screen.width*.5f,Screen.height*.5f)+new Vector2(at.x-640,360-at.y)*Mathf.Min(Screen.width/1280f,Screen.height/720f);
            var state=new UnityEngine.InputSystem.LowLevel.MouseState{position=pixel,buttons=(ushort)(down?1:0)};
            UnityEngine.InputSystem.InputSystem.QueueStateEvent(mouse,state);
            yield return null;yield return new WaitForEndOfFrame();
        }
        Vector2 OnPad(float x,float y)=>RemoteRect.center+new Vector2(x,-y)*RemoteRect.width;
        System.Collections.IEnumerator Tap(Vector2 at){
            yield return Act(at,true);yield return Act(at,false);
        }
        Begin("C","C04",Operation.Prostate);
        yield return null;
        for(int i=0;i<2;i++){
            Check(Task.kind==(i==0?"region":"side"),"case bank");
            Best.use();yield return null;
            int choice=Task.answer[0];
            var pos=LcdOption(choice);
            yield return Tap(ConsoleRect.center+new Vector2(pos.x,-pos.y)*ConsoleRect.width);
            Check(step==2&&part==choice+1,"LCD option");
            Best.use();
        }
        Check(Task.kind=="park","cart");
        Best.use();Best.use();Best.use();Approach();
        yield return null;yield return new WaitForEndOfFrame();
        Check(Task.kind=="laser"&&remoteLayer&&remoteLayer.gameObject.activeSelf&&CanOperate(Best),"approach");
        yield return Capture("pendant-start");
        yield return Tap(OnPad(.274f,-.217f));Check(!remoteOn,"power off");
        yield return Tap(OnPad(.274f,-.217f));Check(remoteOn,"power on");
        yield return Tap(OnPad(.241f*.675f,.303f+.157f*.675f));Check(!BeamEnabled,"stow");
        yield return Tap(OnPad(.383f*.675f,.303f+.157f*.675f));Check(BeamEnabled,"enable");
        yield return Tap(OnPad(0,-.301f));Check(fieldZoom==1,"zoom");
        yield return Tap(OnPad(.060f,-.078f));Check(beamSteps.x==-2,"move");
        yield return Tap(OnPad(-.274f,-.207f));Check(beamSteps==InitialAim&&fieldZoom==0,"reset");
        for(int i=0;i<3;i++)yield return Tap(OnPad(.061f,-.078f));
        for(int i=0;i<4;i++)yield return Tap(OnPad(0,-.139f));
        Check(BeamCentred,"centre");
        var centre=OnPad(0,-.078f);
        yield return Act(centre,true);
        Check(pressedSpot==Best&&holdTime>0&&!IsMoving,"hold");
        yield return Act(centre,false);
        Check(pressedSpot==null&&holdTime==0&&!IsMoving,"release interrupts");
        yield return Capture("pendant-aligned");
        yield return Act(centre,true);
        float startTime=Time.unscaledTime;
        while(!IsMoving&&Time.unscaledTime-startTime<4)yield return null;
        Check(IsMoving,"hold to submit");
        yield return Act(centre,false);
        while(IsMoving)yield return null;
        Check(page==Page.Summary&&misses==0,"settlement");
        Home();yield return null;
        Debug.Log("CASE PENDANT PASS touch, power, stow, enable, rocker, reset, directions, release, hold, settlement");
    }
#endif
    void TestPendantAlignment(){
        if(!BeamEnabled)throw new InvalidOperationException("Pendant initially disabled");
        int right=PendantKey(new Vector2(.064f,-.078f));
        int down=PendantKey(new Vector2(0,-.142f));
        if(right!=RightPad||down!=DownPad||PendantKey(new Vector2(0,-.078f))!=CenterPad)
            throw new InvalidOperationException("Pendant key map");
        for(int i=0;i<3;i++)MovePad(right);
        for(int i=0;i<4;i++)MovePad(down);
        if(!BeamCentred||dwellSeconds[Best]!=.6f)throw new InvalidOperationException("Pendant did not align");
        if(!player.vr){
            bool wasLeft=player.leftHeld,wasRight=player.rightHeld;
            player.leftHeld=player.rightHeld=true;
            bool held=DualAligned();player.rightHeld=false;
            bool released=!DualAligned();player.leftHeld=wasLeft;player.rightHeld=wasRight;
            if(!held||!released)throw new InvalidOperationException("Bimanual input state");
            // Photo-mode tests advance the walk manually, with Update suspended.
            // Refresh both live views before those tests take a screenshot.
            if(photoMode&&remoteLayer){
                remoteLayer.gameObject.SetActive(true);pendant.gameObject.SetActive(false);
                FieldFrame();ShowPendantView(true);
            }
        }
    }
}


