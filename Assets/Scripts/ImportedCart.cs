using UnityEngine;
using static LabAssets;
using static PanelUI;

// Convert the FBX's folded configuration into a bed-side pose. All source
// geometry lives in the same system. Each link has an independent pivot.
public static class ImportedCart {
    static Vector3 V(float x,float y,float z)=>new Vector3(x,y,z);
    static readonly Vector3[] joints={V(-.1288f,1.7083f,.4704f),V(-.0514f,1.7083f,.3573f),V(.0977f,1.7083f,.3545f),V(.1863f,1.7083f,.4566f)};
    static readonly Vector3[] bends={V(-.7496f,1.36f,.022f),V(-.2777f,1.36f,-.3743f),V(.25f,1.36f,-.396f),V(.7376f,1.36f,-.026f)};
    static readonly Vector3[] wrists={V(-.2991f,1.0959f,.4883f),V(-.1981f,1.0959f,.2692f),V(.0112f,1.0959f,.2068f),V(.1963f,1.0959f,.331f)};
    static readonly Vector3[] tips={V(-.1933f,.86741f,.60415f),V(-.18331f,.86741f,.42533f),V(-.05074f,.86741f,.351f),V(.06291f,.86741f,.41358f)};
    static readonly Vector3[] caps={V(-.3817f,1.3986f,.4059f),V(-.2146f,1.3986f,.1537f),V(.0521f,1.3986f,.0976f),V(.2925f,1.3986f,.2649f)};
    const float Lift=.517f;
    public static float Extend(float y)=>y+Lift*Mathf.Clamp01((y-1.215f)/.396f);
    public static Vector3 Socket(int i)=>V((i-1.5f)*.339f,1.711f,-.544f);
    static Vector3 Bend(int i)=>V((i-1.5f)*.485f,1.986f,Mathf.Abs(i-1.5f)>.8f?-.03f:-.205f);
    static Transform Link(LabAssets src,string key,Transform parent,Vector3 a,Vector3 b,Vector3 start,Vector3 end){
        // Extend only along the pivot axis. Leave the profile and joint radii intact.
        var align=Node(key+" axis",parent,start);
        var d=b-a;var ray=end-start;
        var basis=Quaternion.LookRotation(d,Vector3.up);
        align.localRotation=Quaternion.FromToRotation(d,ray)*basis;
        align.localScale=V(1,1,ray.magnitude/d.magnitude);
        var back=Node("Local frame",align);back.localRotation=Quaternion.Inverse(basis);
        src.Piece(key,back,-a);return align;
    }
    public static void Body(LabAssets src,Transform root){
        src.Piece("davBase",root);
    }
    public static void Console(LabAssets src,Transform root){
        var workstation=src.Piece("dvConsole",root,V(-3.648f,0,-.165f));
        workstation.localRotation=Quaternion.Euler(0,-62,0);
    }
    public static void Linkage(LabAssets src,Transform root,int i,Vector3 end, out Transform shoulder,out Transform elbow,out Transform carriage){
        var joint=joints[i]+Vector3.up*Lift;
        var pivot=Bend(i);
        var seat=Socket(i);
        var rail=seat+V(0,0,.097f);
        Vector3 axis=(rail-end).normalized;
        var q=Quaternion.FromToRotation(caps[i]-tips[i],axis);
        var aim=end+q*(wrists[i]-tips[i]);
        shoulder=Node("Arm "+(i+1),root,joint);
        Link(src,"dvUpper"+i,shoulder,joints[i],bends[i],Vector3.zero,pivot-joint);
        elbow=Node("Elbow "+(i+1),shoulder,pivot-joint);
        Link(src,"dvLower"+i,elbow,bends[i],wrists[i],Vector3.zero,aim-pivot);
        carriage=Node("Rail "+(i+1),elbow,end-pivot);
        carriage.localRotation=q;
        src.Piece("dvRail"+i,carriage,-tips[i]);
    }
    public static Vector3 ParkedTip(int i)=>Socket(i)+V(0,-.243f,.121f);
    public static Transform FloorGroup(LabAssets src,string name,Transform parent,Vector3 pos){
        var group=Node(name,parent,pos);
        if(name=="robot"){
            Body(src,group);Console(src,group);
            src.Piece("dvTower",group,V(3.70f,0,1.443f));NursingLab.FitVisionTower(src,group,V(3.70f,0,1.443f));
        }else{
            int i=name[name.Length-1]-'0';
            var joint=joints[i]+Vector3.up*Lift;
            var pivot=Bend(i);
            if(name.StartsWith("arm"))Link(src,"dvUpper"+i,group,joints[i],bends[i],joint,pivot);
            else{
                var end=ParkedTip(i);
                var q=Quaternion.FromToRotation(caps[i]-tips[i],Socket(i)+V(0,0,.097f)-end);
                Link(src,"dvLower"+i,group,bends[i],wrists[i],pivot,end+q*(wrists[i]-tips[i]));
                var rail=Node("Rail "+(i+1),group,end);rail.localRotation=q;
                src.Piece("dvRail"+i,rail,-tips[i]);
            }
        }
        return group;
    }
}

public sealed partial class NursingLab {
    Transform[] carriage=new Transform[4];
    int lastDock=-2;
    int DockedCount{
        get{
            if(Code=="S05")return PortCount;
            if(Code!="S04"||Task.kind=="assembly"||Task.kind=="armset")return 0;
            return Task.kind=="dock"?Task.arm-(Retro?1:0):PortCount;
        }
    }
    void DevicePose(){
        var count=DockedCount;
        if(lastDock==count&&arms[0]&&arms[0].parent==robot)return;
        lastDock=count;
        for(int i=0;i<4;i++){
            ClearNode(ref arms[i]);
            int n=i-(Retro?1:0);
            bool docked=n>=0&&n<count;
            var tip=docked?PortHead(n)+V(0,.013f,0):ImportedCart.ParkedTip(i);
            ImportedCart.Linkage(assets,robot,i,tip,out arms[i],out fore[i],out carriage[i]);
            var plate=Node("臂号",arms[i],V((i-1.5f)*.485f,2.102f,Mathf.Abs(i-1.5f)>.8f?-.111f:-.288f)-arms[i].localPosition);
            assets.Shape(plate,default,V(.086f,.097f,.009f),0xE5EFF1);
            SurfaceLabel(plate,V(0,0,-.006f),(i+1).ToString(),.058f,.087f,Ink);
        }
    }
}

