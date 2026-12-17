using UnityEngine;
using System.IO;
using static LabAssets;
using static UnityEngine.Mathf;

public sealed class FirstPersonHands {
    readonly Transform root;
    readonly Transform[] wrists=new Transform[2];
    readonly SkinnedMeshRenderer[] mesh=new SkinnedMeshRenderer[2];
    readonly Material[] varnish=new Material[2];
    readonly Transform[] cuffs=new Transform[2];
    readonly Arm[] forearms=new Arm[2];
    // The wrist follows the hand, the proximal end stays below the camera.
    sealed class Arm{
        const int n=22,rows=15;
        readonly Mesh skin;
        readonly MeshRenderer r;
        readonly Vector3[] vert=new Vector3[n*rows], normals=new Vector3[n*rows];
        readonly Color32[] clr=new Color32[n*rows];
        readonly Material bare,coat;
        public Arm(Transform parent,Material own,LabAssets assets){
            var root=Node("Forearm",parent);
            bare=own;coat=new Material(own);coat.color=Tint(0x237D89);
            r=root.gameObject.AddComponent<MeshRenderer>();
            r.sharedMaterial=own;
            skin=new Mesh{name="Sleeve"};skin.MarkDynamic();
            root.gameObject.AddComponent<MeshFilter>().sharedMesh=skin;
            var tri=new int[6*n*(rows-1)];var uv=new Vector2[n*rows];int k=0;
            for(int i=0;i<rows;i++)for(int j=0;j<n;j++){
                int a=i*n+j,b=i*n+(j+1)%n;
                clr[a]=new Color32(255,255,255,0);uv[a]=new Vector2(j/(float)n,i/(float)rows);
                if(i>0){
                    tri[k++]=a-n;tri[k++]=b-n;tri[k++]=a;
                    tri[k++]=a;tri[k++]=b-n;tri[k++]=b;
                }
            }
            skin.vertices=vert;skin.triangles=tri;skin.colors32=clr;skin.uv=uv;
            skin.bounds=new Bounds(Vector3.zero,Vector3.one*3);
        }
        public void Dress(bool dressed){r.sharedMaterial=dressed?coat:bare;}
        public void Adjust(Vector3 wrist,Quaternion rotation,int sign,bool dressed){
            Vector3 z=rotation*Vector3.back;
            var p=wrist+z*.043f;var end=V(sign*.315f,-.447f,.019f);
            var lead=p+z*.089f;
            Vector3 x=rotation*Vector3.right;
            for(int i=0;i<rows;i++){
                float u=i/(rows-1f),t=u*(.56f+.44f*u);
                var mid=Vector3.Lerp(Vector3.Lerp(p,lead,t),Vector3.Lerp(lead,end,t),t);
                var axis=Vector3.Lerp(lead-p,end-lead,t).normalized;
                Vector3 y=Vector3.Cross(axis,x).normalized;x=Vector3.Cross(y,axis);
                float w=.0315f+.0225f*SmoothStep(0,1,t*1.81f);
                if(dressed)w+=.0098f*SmoothStep(0,1,t*7)+.002f*Sin(u*39);
                for(int j=0;j<n;j++){
                    float a=2*PI*j/n;
                    var normal=Cos(a)*x+Sin(a)*y;
                    vert[i*n+j]=mid+(Cos(a)*x+Sin(a)*y*Lerp(.766f,.98f,t))*w*(dressed?1+.035f*Sin(7*a+u*5):1);
                    normals[i*n+j]=normal;
                }
            }
            skin.vertices=vert;skin.normals=normals;
        }
    }
    static Vector3 V(float x,float y,float z)=>new Vector3(x,y,z);
    static Vector3 Read(BinaryReader r)=>V(r.ReadSingle(),r.ReadSingle(),r.ReadSingle());
    public FirstPersonHands(Viewer player,LabAssets assets){
        root=Node("Anatomical hands",player.eye.transform);
        TextAsset data=Resources.Load<TextAsset>("hands");
        using(var r=new BinaryReader(new MemoryStream(data.bytes))){
            int n=r.ReadInt32(),k=r.ReadInt32();
            var tri=new int[k];
            for(int i=0;i<k;i++)tri[i]=r.ReadInt32();
            var c=new Color32[n];
            var uv=new Vector2[n];
            for(int i=0;i<n;i++){byte b=(byte)(r.ReadSingle()*255);c[i]=new Color32(b,b,b,0);}
            var pos=new Vector3[5][];var norm=new Vector3[5][];
            for(int shape=0;shape<5;shape++){
                pos[shape]=new Vector3[n];norm[shape]=new Vector3[n];
                for(int i=0;i<n;i++){
                    pos[shape][i]=Read(r);norm[shape][i]=Read(r);
                    if(shape==0)uv[i]=new Vector2(pos[shape][i].x*3,pos[shape][i].z*3);
                    else{pos[shape][i]-=pos[0][i];norm[shape][i]-=norm[0][i];}
                }
            }
            for(int h=1;h>=0;h--){
                if(h==0){
                    for(int s=0;s<5;s++)for(int j=0;j<n;j++){pos[s][j].x*=-1;norm[s][j].x*=-1;}
                    for(int j=0;j<k;j+=3){int t=tri[j+1];tri[j+1]=tri[j+2];tri[j+2]=t;}
                }
                var m=new Mesh{name=h==0?"Left hand":"Right hand"};
                m.vertices=pos[0];m.normals=norm[0];m.triangles=tri;m.colors32=c;m.uv=uv;
                for(int j=1;j<5;j++)m.AddBlendShapeFrame("Pose"+j,100,pos[j],norm[j],null);
                // In the headset, the OpenXR grip pose is the parent, so the wrist also
                // receives the final before-render tracking adjustment without lag.
                var wrist=wrists[h]=Node(m.name,player.vr?player.hands[h]:root);
                if(player.vr){
                    wrist.localRotation=Quaternion.Euler(4,h==0?8:-8,h==0?61:-61);
                    wrist.localPosition=wrist.localRotation*V(0,.014f,-.062f);
                }
                var sk=mesh[h]=wrist.gameObject.AddComponent<SkinnedMeshRenderer>();
                sk.sharedMesh=m;sk.localBounds=new Bounds(Vector3.zero,Vector3.one*.57f);
                sk.updateWhenOffscreen=true;
                varnish[h]=new Material(Resources.Load<Shader>("Lab"));varnish[h].SetFloat("_Finish",2);
                sk.sharedMaterial=varnish[h];
                var cuff=cuffs[h]=Node("Cuff",wrist);
                for(int a=0;a<4;a++){
                    float w=.077f+.003f*a;
                    var ring=assets.Shape(cuff,V(0,0,-.054f-.007f*a),V(w,.005f,w*.815f),a==0?0xE2FBFC:a<3?0x82C9CE:0x1F8F9B,PrimitiveType.Cylinder);
                    ring.localRotation=Quaternion.Euler(90,0,0);
                }
                if(!player.vr)forearms[h]=new Arm(root,varnish[h],assets);
            }
        }
        Resources.UnloadAsset(data);Show(false);
    }
    public void Show(bool show){if(root.gameObject.activeSelf!=show)root.gameObject.SetActive(show);}
    int lastDress=-1;
    public void Dress(bool uniform){
        if(lastDress==(uniform?1:0))return;
        lastDress=uniform?1:0;
        for(int h=0;h<2;h++){
            varnish[h].color=Tint(uniform?0xB3E1E3:0xE9B193);
            cuffs[h].gameObject.SetActive(uniform);forearms[h]?.Dress(uniform);
        }
    }
    public void Pose(int h,Vector3 p,Quaternion rotation,float fist,float point,float cup){
        var w=wrists[h];w.localPosition=p;w.localRotation=rotation;
        forearms[h].Adjust(p,rotation,h==0?-1:1,lastDress==1);
        Blend(h,fist,point,cup);
    }
    public void PoseTracked(int h,float trigger,float grip){
        var grab=Clamp01(grip);
        Blend(h,grab,(1-grab)*(1-Clamp01(trigger))*.83f,(1-grab)*Clamp01(trigger));
    }
    void Blend(int h,float fist,float point,float cup){
        var skin=mesh[h];
        float total=Max(1,fist+point+cup);
        Set(skin,0,Max(0,1-fist-point-cup));Set(skin,1,fist/total);
        Set(skin,2,point/total);Set(skin,3,cup/total);
    }
    static void Set(SkinnedMeshRenderer r,int i,float w){
        float value=100*Clamp01(w);if(Abs(r.GetBlendShapeWeight(i)-value)>.35f)r.SetBlendShapeWeight(i,value);
    }
}
