using System;
using UnityEngine;
using static PanelUI;
using static LabAssets;

// All views share the same three meshes used on the tray. Never apply exploded
// offsets or changes of visibility to the instrument on the task spindle.
public sealed partial class NursingLab {
    enum TriView { Full, Explode, Trio, A, B, C, Wrist }
    sealed class TriStudio {
        public Transform stage, model, overview;
        public readonly Transform[] pieces=new Transform[3];
        public readonly Bounds[] boxes=new Bounds[3];
        public readonly Vector3[] home=new Vector3[3];
        public readonly Quaternion[] basis=new Quaternion[3];
        public readonly Vector3[] size=new Vector3[3];
        public int id, picked;
        public bool study, test, board, drag, pan;
        public TriView mode;
        public float pixel, depth, factor=1, pitch, yaw, fit;
        public Vector3 offset;
        public Bounds frame;
        public UnityEngine.UI.Text magnification;
        public bool Named=>study&&(!test||picked!=0);
        public bool Browse=>study&&!board&&!test;
        public bool Wrist=>mode==TriView.Wrist;
        public bool Trio=>mode==TriView.Trio;
    }
    TriStudio tri;
    static Mesh triSweep;
    static readonly string[][] triNames={
        new[]{"剪刃与腕关节","长杆","驱动盒"},
        new[]{"钳口与腕关节","长杆","驱动盒"},
        new[]{"电钩与腕关节","长杆","驱动盒"},
        new[]{"管身","连接座","密封件"},
        new[]{"钝头","杆身","握柄"},
        new[]{"插座","线缆","插头"},
        new[]{"钳口","杆身","手柄"},
        new[]{"镜杆","镜柄","线缆与插头"}
    };
    string TriName(int i){
        if(!tri.Named)return "第"+(i+1)+"段";
        int id=tri.id;
        return triNames[id==1?0:id==7?2:id<=8?1:id==9?3:id==10?4:id<=12?5:id<=14?6:7][i];
    }
    // An opaque, unlit cyclorama behind the meshes. It stays at the same depth
    // relative to both eyes and uses the existing project shader.
    void TriBackdrop(){
        if(!triSweep){
            const int nx=56,ny=36;
            Vector3[] p=new Vector3[(nx+1)*(ny+1)];
            Color[] c=new Color[p.Length];
            int[] faces=new int[6*nx*ny];
            for(int j=0,jj=0;j<=ny;j++)for(int i=0;i<=nx;i++){
                float u=i*2f/nx-1, v=j*2f/ny-1;
                int s=j*(nx+1)+i;
                p[s]=new Vector3(u,v,0);
                float light=Mathf.Exp(-14f*(u*u+(v-.015f)*(v-.015f)));
                c[s]=Color.Lerp(Tint(0x8A9AA9),Tint(0xE8EDF0),light);
                if(i==nx||j==ny)continue;
                int t=s+nx+1;
                faces[jj++]=s;faces[jj++]=t;faces[jj++]=t+1;
                faces[jj++]=s;faces[jj++]=t+1;faces[jj++]=s+1;
            }
            triSweep=new Mesh{name="Instrument backdrop",vertices=p,colors=c,triangles=faces};
            triSweep.RecalculateNormals();triSweep.UploadMeshData(true);
        }
        var wall=Node("Studio",tri.stage,V(0,0,tri.depth*1.3f));
        wall.localScale=V(9f,6f,1)*tri.depth;
        wall.gameObject.AddComponent<MeshFilter>().sharedMesh=triSweep;
        wall.gameObject.AddComponent<MeshRenderer>().sharedMaterial=assets.Swatch(0xFEFFFF);
    }
    static Bounds TriBounds(Transform part,Transform root){
        var r=part.GetComponentInChildren<MeshRenderer>(true);
        if(!r)throw new InvalidOperationException("Missing instrument geometry: "+part.name);
        // Convert all eight corners to the unscaled instrument's native frame,
        // also allowing an extra transformed parent between a part and its mesh.
        Matrix4x4 m=Matrix4x4.identity;
        for(var t=r.transform;t!=root;t=t.parent)m=Matrix4x4.TRS(t.localPosition,t.localRotation,t.localScale)*m;
        var b=r.localBounds;
        Bounds result=new Bounds(m.MultiplyPoint3x4(b.center),Vector3.zero);
        for(int n=0;n<8;n++)result.Encapsulate(m.MultiplyPoint3x4(TriCorner(b,n)));
        return result;
    }
    static Vector3 TriCorner(Bounds b,int n){
        var a=b.min;var h=b.max;
        return V((n&1)==0?a.x:h.x,(n&2)==0?a.y:h.y,(n&4)==0?a.z:h.z);
    }
    void OpenTriStudio(int id,TriView mode,bool study,bool test=false,int picked=0,bool board=false){
        ClearNode(ref specimen);OpenDetail();
        tri=new TriStudio{id=id,study=study&&!exam,test=test&&!exam,picked=picked,board=board&&!exam,depth=player.vr?1.65f:.96f};
        tri.stage=specimen=Node("器械观察",player.eye.transform,V(0,0,tri.depth));
        TriBackdrop();
        inspection=Node("Orbit",specimen);
        tri.model=assets.Piece(ReferenceKey(id),inspection);
        tri.overview=assets.Piece(ReferenceKey(id),specimen);
        for(int n=0;n<3;n++){
            Transform p=tri.model.GetChild(n);
            tri.pieces[n]=p;
            tri.home[n]=p.localPosition;
            tri.basis[n]=p.localRotation;
            tri.size[n]=p.localScale;
            tri.boxes[n]=TriBounds(p,tri.model);
        }
        TriSelect(mode);
    }
    float TriUnits()=>player.vr?.00186f:2f*tri.depth*Mathf.Tan(player.eye.fieldOfView*.5f*Mathf.Deg2Rad)/720f*Mathf.Min(1f,player.eye.aspect*720f/1280f);
    Vector3 TriAnchor(float x,float y)=>V(x-640,360-y,0)*tri.pixel;
    // Perspective framing. Fit all projected corners against each panel's four
    // boundaries, including the depth shift of off-centre parts in the triptych.
    float TriFit(Bounds b,Quaternion angle,Vector3 centre,float width,float height){
        float d=tri.depth;
        float hx=width*.5f*tri.pixel,hy=height*.5f*tri.pixel,inv=1e-6f;
        for(int k=0;k<8;k++){
            Vector3 p=angle*(TriCorner(b,k)-b.center);
            float z=p.z/d;
            inv=Mathf.Max(inv,Mathf.Abs(p.x-centre.x*z)/hx-z);
            inv=Mathf.Max(inv,Mathf.Abs(p.y-centre.y*z)/hy-z);
            inv=Mathf.Max(inv,Mathf.Abs(z)*1.5f);
        }
        return 1f/inv;
    }
    Vector3 TriSpread(int n){
        // Sort disconnected accessories left to right without changing their
        // native scale. This also separates overlapping coils and end fittings.
        float total=tri.boxes[0].size.x+tri.boxes[1].size.x+tri.boxes[2].size.x;
        float gap=total*.075f;
        float x=-.5f*total-gap;
        for(int j=0;j<n;j++)x+=tri.boxes[j].size.x+gap;
        Vector3 c=tri.boxes[n].center;
        bool axial=tri.id<=10||tri.id==13||tri.id==14;
        return V(x+tri.boxes[n].extents.x-c.x,axial?0:-c.y,axial?0:-c.z);
    }
    void TriSelect(TriView mode){
        if(mode==TriView.Wrist&&tri.id>8)mode=TriView.A;
        tri.mode=mode;
        tri.magnification=null;
        tri.overview.gameObject.SetActive(tri.Trio);
        int single=mode>=TriView.A&&mode<=TriView.C?(int)mode-(int)TriView.A:-1;
        bool first=true;
        for(int n=0;n<3;n++){
            var p=tri.pieces[n];
            p.localScale=tri.size[n];p.localRotation=tri.basis[n];
            Vector3 shift=mode==TriView.Explode?TriSpread(n):Vector3.zero;
            p.localPosition=tri.home[n]+shift;
            bool active=tri.Wrist?n<2:single<0||single==n;
            p.gameObject.SetActive(active);
            if(!active)continue;
            var box=tri.boxes[n];box.center+=shift;
            if(first){tri.frame=box;first=false;}else tri.frame.Encapsulate(box);
        }
        if(tri.Wrist)tri.frame=new Bounds(V(-.255f,0,0),V(.032f,.010f,.008f));
        tri.model.localPosition=tri.Trio?Vector3.zero:-tri.frame.center;
        TriReset();
        DrawTriUI();
    }
    Quaternion TriDefault(int segment){
        if(segment==0&&tri.id<=8)return Quaternion.Euler(tri.id==2?-22:0,0,0);
        if(segment==1&&(tri.id<=8||tri.id==10||tri.id==13||tri.id==14))return Quaternion.Euler(-12,-14,-12);
        if(tri.id==11||tri.id==12||tri.id==15)return Quaternion.Euler(-7,0,0);
        if(segment==2&&tri.id<9)return Quaternion.Euler(-12,-51,0);
        return Quaternion.Euler(-9,0,0);
    }
    void TriReset(){
        tri.pixel=TriUnits();tri.offset=Vector3.zero;tri.factor=1;tri.drag=tri.pan=false;
        tri.pitch=tri.yaw=0;
        if(tri.Trio){
            inspection.localPosition=Vector3.zero;inspection.localRotation=Quaternion.identity;inspection.localScale=Vector3.one;
            var q=TriDefault(-1);
            var centre=TriAnchor(640,tri.test?222:196);
            var scale=TriFit(tri.frame,q,centre,1070,tri.test?100:142);
            tri.overview.localPosition=centre-q*tri.frame.center*scale;
            tri.overview.localRotation=q;tri.overview.localScale=Vector3.one*scale;
            for(int n=0;n<3;n++){
                var p=tri.pieces[n];var b=tri.boxes[n];
                q=TriDefault(n);
                centre=TriAnchor(230+410*n,412);
                scale=TriFit(b,q,centre,356,213);
                p.localPosition=centre+q*(tri.home[n]-b.center)*scale;
                p.localRotation=q*tri.basis[n];p.localScale=tri.size[n]*scale;
            }
            return;
        }
        var angle=TriDefault(tri.Wrist?0:(int)tri.mode-(int)TriView.A);
        tri.pitch=angle.eulerAngles.x;tri.yaw=angle.eulerAngles.y;
        tri.fit=TriFit(tri.frame,angle,TriAnchor(640,tri.test?354:326),tri.Wrist?1140:1110,tri.test?334:404);
        TriPose();
    }
    void TriPose(){
        Quaternion pose=Quaternion.Euler(tri.pitch,tri.yaw,0);
        if(!tri.Wrist&&tri.mode==TriView.B)pose*=Quaternion.Euler(0,0,TriDefault(1).eulerAngles.z);
        tri.factor=Mathf.Clamp(tri.factor,.42f,tri.Wrist?2.3f:6f);
        // Leave room between the near plane and the closest part, even when a
        // long shaft has been zoomed in and turned towards the camera.
        Vector3 size=tri.frame.extents;
        Vector3 z=Quaternion.Inverse(pose)*Vector3.forward;
        float reach=Mathf.Abs(z.x)*size.x+Mathf.Abs(z.y)*size.y+Mathf.Abs(z.z)*size.z;
        float scale=Mathf.Min(tri.fit*tri.factor,tri.depth*.76f/Mathf.Max(.00001f,reach));
        inspection.localRotation=pose;
        inspection.localPosition=TriAnchor(640,tri.test?354:326)+tri.offset*tri.pixel;
        inspection.localScale=Vector3.one*scale;
        if(tri.magnification)tri.magnification.text=Mathf.RoundToInt(scale*100/tri.fit)+"%";
    }
    void TriBrowse(int delta){
        if(!tri.Browse)return;
        OpenTriStudio((tri.id+14+delta)%15+1,tri.mode,true);
    }
    void TriZoom(float factor){tri.factor*=factor;TriPose();}
    bool TriInput(bool over){
        if(tri==null||!tri.stage||specimen!=tri.stage||page!=Page.Detail)return false;
        if(player.back||(!player.vr&&LabInput.GetKeyDown(KeyCode.I))){ExitDetail();return true;}
        if(Mathf.Abs(tri.pixel-TriUnits())>1e-7f)TriReset();
        if(!player.vr){
            if(LabInput.GetKeyDown(KeyCode.LeftArrow)){TriBrowse(-1);return true;}
            if(LabInput.GetKeyDown(KeyCode.RightArrow)){TriBrowse(1);return true;}
            for(int n=0;n<3;n++)if(LabInput.GetKeyDown(KeyCode.Alpha1+n)||LabInput.GetKeyDown(KeyCode.Keypad1+n)){
                TriSelect((TriView)((int)TriView.A+n));return true;
            }
            if(LabInput.GetKeyDown(KeyCode.R)){TriReset();return true;}
        }
        if(tri.Trio)return true;
        float dx=0,dy=0,amount=0;
        if(player.vr){
            dx=Mathf.Clamp(player.move.x+player.inspectAxis.x,-1,1)*105*Delta;
            dy=-player.move.y*105*Delta;
            amount=player.inspectAxis.y*1.1f*Delta;
        }else{
            if(LabInput.GetMouseButtonDown(0))tri.drag=!over;
            if(LabInput.GetMouseButtonDown(1))tri.pan=!over;
            if(!LabInput.GetMouseButton(0))tri.drag=false;
            if(!LabInput.GetMouseButton(1))tri.pan=false;
            float mx=LabInput.GetAxisRaw("Mouse X"),my=LabInput.GetAxisRaw("Mouse Y");
            if(tri.drag){dx=mx*2.25f;dy=-my*2.25f;}
            if(tri.pan){
                var offset=tri.offset+V(mx,my,0)*(7200f/Mathf.Max(1,Mathf.Min(Screen.height,Screen.width*9/16)));
                float limit=530*Mathf.Max(1,tri.factor);
                tri.offset=V(Mathf.Clamp(offset.x,-limit,limit),Mathf.Clamp(offset.y,-limit*.5f,limit*.5f),0);
            }
            if(!over)amount=LabInput.mouseScrollDelta.y*.135f;
        }
        if(dx!=0||dy!=0||amount!=0||tri.pan){
            tri.pitch=(tri.pitch+dy+(tri.Wrist?dx:0))%360;
            if(!tri.Wrist)tri.yaw=(tri.yaw+dx)%360;
            TriZoom(Mathf.Exp(amount));
        }
        return true;
    }
}
