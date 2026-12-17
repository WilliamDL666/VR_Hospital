using System;
using UnityEngine;
using static PanelUI;
using static LabAssets;

public sealed partial class NursingLab {
    const int Alloy=0xA8C3D1,MetalShade=0x496D80,Seal=0x092233,Copper=0xFFCB81;
    const int LeadCount=5, AllLeads=(1<<LeadCount)-1;
    static readonly int[] CableCoat={0x4CB965,0x248BEE,0x3475C4,0xD2E3ED,0x293D5B};
    static readonly string[] SocketNames={"Monopolar 1","Bipolar","负极板","气腹管路","镜头输入"};
    static readonly Vector3 EnergyFace=V(3.705f,1.412f,1.01f),FlowFace=V(3.705f,1.153f,1.012f),
        CameraFace=V(3.705f,.964f,1.014f),MonitorFace=V(3.711f,2.012f,1.132f);
    static Vector3 JackPoint(int i){
        switch(i){
            case 0:return EnergyFace+VisionBayScale*V(-.2242f,.055f,-.004f);
            case 1:return EnergyFace+VisionBayScale*V(-.2242f,-.030f,-.004f);
            case 2:return EnergyFace+VisionBayScale*V(.253f,-.111f,-.008f);
            case 3:return FlowFace+VisionBayScale*V(.175f,-.068f,-.035f);
            default:return CameraFace+VisionBayScale*V(.148f,0,-.022f);
        }
    }
    static readonly Vector3 WireStand=V(3.85f,0,-.452f),WireFocus=V(3.85f,1.566f,1.01f);
    static Vector3 RestPoint(int i)=>V(4.211f,1.882f-.193f*i,.935f);
    void Collar(Transform root,Vector3 p,float radius,float depth,int tint){
        var t=assets.Shape(root,p,V(radius*2,depth*.5f,radius*2),tint,PrimitiveType.Cylinder);
        t.localRotation=Quaternion.Euler(90,0,0);
    }
    Transform LeadEnd(Transform parent,Vector3 p,int wire,bool plugged){
        var root=CabinetPanel("vi9Plug"+wire,parent,p,2);
        if(plugged)root.localRotation=DockTilt;
        return root;
    }
    // A genuine round tube, with parallel-transported frames so its silhouette and highlights
    // remain stable from either eye. Buffers persist across the grab / return board cache.
    sealed class RoundLead {
        const int Rows=69,Sides=14;
        readonly Vector3[] pos=new Vector3[Rows*Sides],normal=new Vector3[Rows*Sides];
        readonly Vector3[] centers=new Vector3[Rows];
        readonly Vector2[] disc=new Vector2[Sides];
        readonly Mesh mesh=new Mesh{name="Flexible silicone lead"};
        readonly int lead;
        public RoundLead(int wire){
            lead=wire;
            var ids=new int[(Rows-1)*Sides*6];
            var white=new Color32[pos.Length];
            int at=0;
            for(int j=0;j<Sides;j++){
                float a=j*Mathf.PI*2/Sides;
                disc[j]=new Vector2(Mathf.Cos(a),Mathf.Sin(a));
                for(int i=0;i<Rows-1;i++){
                    int x=i*Sides+j,y=i*Sides+(j+1)%Sides;
                    ids[at++]=x;ids[at++]=y;ids[at++]=x+Sides;
                    ids[at++]=x+Sides;ids[at++]=y;ids[at++]=y+Sides;
                }
            }
            for(int i=0;i<white.Length;i++)white[i]=new Color32(255,255,255,0);
            mesh.MarkDynamic();mesh.vertices=pos;mesh.triangles=ids;mesh.colors32=white;
        }
        public void Attach(Transform rack,Material paint){
            var go=Node("Insulated cable",rack).gameObject;
            go.AddComponent<MeshFilter>().sharedMesh=mesh;
            go.AddComponent<MeshRenderer>().sharedMaterial=paint;
        }
        public void Release(){if(mesh)UnityEngine.Object.Destroy(mesh);}
        static Vector3 Arc(Vector3 p,Vector3 a,Vector3 b,Vector3 q,float t){
            float u=1-t;return u*u*u*p+3*u*u*t*a+3*u*t*t*b+t*t*t*q;
        }
        // Sweep one continuous hose directly out of its moulded tail. The far
        // length hangs under gravity, then runs out of the view to the field.
        public void Bend(Vector3 p,Vector3 dir,bool inserted,bool held=false){
            Vector3 drop,top;
            if(inserted){
                // Route the upper pair left, the remaining channels right, so the
                // lead from a filled socket does not cover a later target.
                float side=lead<2?3.306f+.052f*lead:lead==2?4.064f:lead==3?4.003f:3.942f;
                drop=V(side,p.y-.24f,.727f-.037f*lead);
                top=V(side,p.y-.063f,drop.z);
            }else if(held){
                drop=p+dir*.16f+V(.12f,-.25f,0);
                drop.y=Mathf.Max(.24f,drop.y);
                top=drop+Vector3.up*.124f;
            }else{
                drop=V(4.686f-.058f*lead,p.y-.208f,.94f-.019f*lead);
                top=V(drop.x,p.y-.064f,drop.z);
            }
            var bend=V(drop.x-.074f,.045f+.017f*lead,.44f-.089f*lead);
            var ankle=V(1.015f+.037f*lead,.025f+.012f*lead,-.137f+.114f*lead);
            var tail=V(.263f,.79f,-.27f+.097f*lead);
            for(int i=0;i<Rows;i++){
                float u=i*4f/(Rows-1);
                if(u<1)centers[i]=Arc(p,p+dir*(inserted?.124f:.075f),top,drop,u);
                else if(u<2)centers[i]=Arc(drop,drop-Vector3.up*(drop.y*.46f),bend+V(.138f,0,.075f),bend,u-1);
                else if(u<3)centers[i]=Arc(bend,bend-V(.705f,0,.397f),ankle+V(.698f,0,0),ankle,u-2);
                else centers[i]=Arc(ankle,ankle-V(.44f,0,0),tail+V(.296f,-.165f,0),tail,u-3);
            }
            Vector3 right=Vector3.right;
            for(int i=0;i<Rows;i++){
                var t=(centers[Mathf.Min(Rows-1,i+1)]-centers[Mathf.Max(0,i-1)]).normalized;
                var up=Vector3.Cross(t,right);
                if(up.sqrMagnitude<.0001f)up=Vector3.Cross(t,Vector3.up);
                up.Normalize();right=Vector3.Cross(up,t);
                float r=lead==3?.0092f:lead==4?.0078f:.0056f;
                for(int j=0;j<Sides;j++){
                    int k=i*Sides+j;
                    normal[k]=right*disc[j].x+up*disc[j].y;
                    pos[k]=centers[i]+r*normal[k];
                }
            }
            mesh.vertices=pos;mesh.normals=normal;mesh.RecalculateBounds();
        }
    }
    readonly RoundLead[,] hoses=new RoundLead[2,LeadCount];
    RoundLead extended;
    Transform carriedLead,handPlug;

    static readonly Quaternion TrayTilt=Quaternion.Euler(10,67,0);
    static readonly Quaternion DockTilt=Quaternion.Euler(0,180,0);
    const float TrayZoom=1.16f,PlugOrigin=.043f;
    static Vector3 PlugTail(Transform plug)=>plug.TransformPoint(V(0,0,.093f));
    void RunLead(){
        if(extended==null||!handPlug||Task?.kind!="wire"||carrying<0)return;
        handPlug.localPosition=Vector3.zero;handPlug.localRotation=Quaternion.identity;
        float zoom=TrayZoom;
        if(IsMoving&&moveName=="wire"&&(hasParcel&&!pickedUp||!hasParcel&&pickedUp)){
            if(!hasParcel||active==returnPoint){
                float t=Ease((armReach-.42f)/.58f);
                handPlug.position=Vector3.Lerp(handPlug.position,RestPoint(carrying),t);
                handPlug.rotation=Quaternion.Slerp(handPlug.rotation,TrayTilt,t);
            }else if(active.goal){
                // First align the keyed profile. The final travel is along the socket axis.
                float aim=Ease((armReach-.43f)/.43f),push=Ease((armReach-.86f)/.14f);
                handPlug.position=Vector3.Lerp(handPlug.position,toPos-Vector3.forward*(PlugOrigin+.067f*(1-push)),aim);
                handPlug.rotation=Quaternion.Slerp(handPlug.rotation,DockTilt,aim);
                zoom=Mathf.Lerp(TrayZoom,1,aim);
            }
        }
        handPlug.localScale=Vector3.one*zoom;
        extended.Bend(PlugTail(handPlug),handPlug.forward,false,true);
    }
    // Cache idle and held views so returning a plug does not rebuild the tower.
    readonly Transform[] cableBoards=new Transform[2];
    Transform completeTower,towerBackground;
    void KeepConnectedBoard(){
        if(Task?.kind!="wire"||step!=3||!FeedReady||!cableBoards[0])return;
        completeTower=cableBoards[0];cableBoards[0]=null;
        completeTower.name="影像系统 · 连接完成";
    }
    bool WiredRoom=>completeTower&&completeTower.parent==room;
    void StationaryDisplay(){
        if(Task.kind=="wire"){ClearNode(ref towerBackground);return;}
        if(WiredRoom||towerBackground&&towerBackground.parent==room)return;
        var parent=stations;
        try{
            stations=towerBackground=Node("影像系统 · 待机",room);
            VisionTower(role=="S"||only=="C04");
        }finally{stations=parent;}
    }
    int lastConnector=-1;
    void ResetBoard(){
        if(lastConnector<0)return;
        for(int i=0;i<2;i++)ClearNode(ref cableBoards[i]);
        lastConnector=-1;liveLine=null;
    }
    RoundLead liveLine;
    readonly VisionState towerDemo=new VisionState{power=true,flow=true,mask=AllLeads};
    VisionState tower=new VisionState();
    Session towerSession;
    bool FeedReady=>tower.mask==AllLeads&&tower.power&&tower.flow;
    Transform leadFault;
    void RejectLead(string at,string reason){
        // Feedback overlays only the status strip. A rejected connection never
        // changes the wire mask, the port LEDs or the plug still in the hand.
        Error(reason+"    "+at+"    未接入");
        ClearNode(ref leadFault);
        leadFault=Node("Connection rejected",stations,FeedbackFace-V(0,0,.026f));
        assets.Shape(leadFault,default,V(.516f,.059f,.008f),0x923D41);
        SurfaceLabel(leadFault,V(0,0,-.006f),reason+"   /   "+at+"   ·   未接入",.472f,.022f,White);
    }
    void ConnectCable(){
        int type=Task.answer[0];
        if(towerSession!=journal){
            towerSession=journal;tower=new VisionState{power=true,flow=true};ResetBoard();
            wireLensOpen=false;
            if(!player.vr)player.SetLock(false);
        }
        bool place=carrying>=0;
        string cable=Task.opts[type];
        objective=step==3?(FeedReady?"五路线缆已接入，点击监视器确认画面":"恢复设备供电，确认监视器画面"):
            (type+1)+" / 5   "+cable+"    "+(!place?"点击右侧插头拿取":exam?"点击匹配接口接入":"点击 "+SocketNames[Task.ports]+" 接口插入");
        extended=null;carriedLead=handPlug=null;
        int key=type*4+(step==3?3:0);
        if(lastConnector!=key||!room)ResetBoard();
        lastConnector=key;
        int mode=place?1:0;
        if(cableBoards[1-mode])cableBoards[1-mode].gameObject.SetActive(false);
        if(!cableBoards[mode]){
            var actions=stations;
            stations=cableBoards[mode]=Node("Vision cart and five leads",room);
            try{
                DrawVision(tower,FeedReady,true);
                for(int i=0;i<LeadCount;i++){
                    bool connected=(tower.mask&(1<<i))!=0;
                    bool held=place&&type==i;
                    var line=hoses[mode,i]??(hoses[mode,i]=new RoundLead(i));
                    line.Attach(stations,assets.Swatch(CableCoat[i]));
                    if(!connected)LeadCaption(i,held);
                    if(held){liveLine=line;continue;}
                    Vector3 origin=connected?JackPoint(i)-V(0,0,PlugOrigin):RestPoint(i);
                    var plug=LeadEnd(stations,origin,i,connected);
                    if(!connected){plug.localRotation=TrayTilt;plug.localScale=Vector3.one*TrayZoom;}
                    line.Bend(PlugTail(plug),plug.forward,connected);
                }
            }finally{stations=actions;}
        }else cableBoards[mode].gameObject.SetActive(true);
        if(place){
            carried=Node("Handheld connector",transform);
            carriedLead=Node("Alignment axis",carried);
            handPlug=LeadEnd(carriedLead,default,type,false);
            carriedLead.localRotation=Quaternion.Euler(22,67,19);
            extended=liveLine;Follow();
            ReturnTo("放回"+cable,RestPoint(type),()=>step=0,.101f);
        }
        for(int i=0;i<LeadCount;i++){
            int k=i;
            if(!place){
                if((tower.mask&(1<<k))!=0||step==3)continue;
                Add("拿取"+Task.opts[k],RestPoint(k),()=>{
                    if(k!=type){RejectLead(Task.opts[k],"线缆不匹配");return;}
                    carrying=k;step=1;Rebuild();
                },k==type,.099f,1.78f);
                continue;
            }
            string caption="插入 "+SocketNames[k];
            Add(caption,JackPoint(k),()=>{
                if(k!=Task.ports||carrying!=type||(tower.mask&(1<<k))!=0){
                    RejectLead(SocketNames[k],"接口不匹配");return;
                }
                tower.mask|=1<<type;
                LogStep(cable+"   已接入 "+SocketNames[k]);
                carrying=-1;Sound(2);
                if(tower.mask!=AllLeads){Finish();return;}
                // All five leads are seated. The monitor comes on immediately;
                // the separate confirmation keeps the signal visible for review.
                tower.power=tower.flow=true;step=3;Rebuild();
            },k==Task.ports,k==2?.032f:.041f,1.78f);
        }
        RegisterVisionControls();
    }
}
