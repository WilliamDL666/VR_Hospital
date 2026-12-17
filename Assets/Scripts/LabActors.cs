using UnityEngine;
using static LabAssets;
public sealed partial class NursingLab {
    sealed class Colleague {
        public Transform chest,head,left,right;
        public InstructorArm elbow;
        public Vector3 origin;
        public float phase,facing;
        public bool directs;
    }
    Colleague instructor,assistant;
    Colleague SpawnStaff(string name, Vector3 feet,float angle,float phase,Transform site=null){
        bool lead=name=="trainer";
        bool masked=!lead;
        float scale=name=="doctor"?1.045f:name=="nurse"?.98f:1;
        var anchor=Node("制服 · "+name,site?site:room,feet);
        anchor.localRotation=Quaternion.Euler(0,angle-180,0);
        anchor.localScale=Vector3.one*scale;
        var pelvis=V(0,.94f,0);
        var torso=Node("Spine",anchor,pelvis);
        var body=assets.Piece("rn9Body",torso,-pelvis);
        Transform Joint(string suffix,Vector3 pos){
            var j=Node(suffix,torso,pos-pelvis);
            assets.Piece("rn9"+suffix,j,-pos);
            return j;
        }
        var head=Joint("Head",V(0,1.477f,0));
        assets.Piece("rn9Face",head,V(0,-1.477f,0));
        if(masked)assets.Piece("rn9Mask",head,V(0,-1.477f,0));
        var a=Joint(masked?"GL":"SL",V(-.177f,1.323f,0));
        var b=Joint(masked?"GR":"SR",V(.177f,1.323f,0));
        InstructorArm elbow=null;
        if(!masked){
            var reach=assets.Piece("rn9Reach",b,-V(.177f,1.323f,0));
            elbow=reach.gameObject.AddComponent<InstructorArm>();
        }
        if(masked){
            var shade=Tint(name=="doctor"?0xDDFCDF:0xDEEEFF);
            var block=new MaterialPropertyBlock();
            block.SetColor("_Color",shade);
            foreach(var part in new[]{body,a,b}){
                var r=part.GetComponentInChildren<MeshRenderer>();
                if(r)r.SetPropertyBlock(block);
            }
        }
        return new Colleague{chest=torso,head=head,left=a,right=b,origin=feet,phase=phase,facing=angle,directs=lead,elbow=elbow};
    }
    Quaternion RestArm(int i)=>Quaternion.identity;
    Transform posture;
    readonly Transform[] thighs=new Transform[2],shins=new Transform[2];
    static readonly Vector3 trunk=V(0,1.034f,-.379f);
    void AttachPatient(){
        posture=Node("Body posture",bedView,trunk);
        var patient=assets.Piece("posture",posture,-trunk);
        if(Renal)SplitSeatArm(patient);
        for(int j=0;j<2;j++){
            var hip=V((j*2-1)*.112f,.004f,-.164f);
            var knee=V(0,0,-.413f);
            thighs[j]=Node("Hip",posture,hip);
            assets.Piece("thigh"+j,thighs[j],-(trunk+hip));
            shins[j]=Node("Knee",thighs[j],knee);
            assets.Piece("shin"+j,shins[j],-(trunk+hip+knee));
        }
    }
    void PostureTick(){
        if(!posture||Code!="C01")return;
        float t=1-Mathf.Exp(-6f*Delta);
        if(Renal){SeatPoseTick(t);return;}
        var lateral=pose==0||pose==1;
        var position=trunk+V(0,(lateral?.144f:0)+.003f*Mathf.Sin(Time.time*1.41f),0);
        posture.localPosition=Vector3.Lerp(posture.localPosition,position,t);
        posture.localRotation=Quaternion.Slerp(posture.localRotation,Quaternion.Euler(0,0,pose==0?76:pose==1?-76:0),t);
        for(int i=0;i<2;i++){
            int side=2*i-1;
            thighs[i].localRotation=Quaternion.Slerp(thighs[i].localRotation,Quaternion.Euler(pose==2?62:0,side*(pose==2?-35:pose==3?-22:0),0),t);
            shins[i].localRotation=Quaternion.Slerp(shins[i].localRotation,Quaternion.Euler(pose==2?-79:0,0,0),t);
        }
    }
    void StaffMotion(){
        PostureTick();
        void Act(Colleague c,bool speaking){
            if(c==null||!c.chest)return;
            var t=Time.time+c.phase;
            float s=Mathf.Sin(t*1.75f),b=Mathf.Sin(t*.87f);
            float attention=Mathf.Clamp01(2.32f-Dist(c.origin,player.position)*.52f);
            c.chest.localRotation=Quaternion.Euler(.22f+s*.18f,.7f*b,.25f*b);
            c.chest.localScale=V(1,1+s*.006f,1);
            float angle=Mathf.Clamp(Mathf.DeltaAngle(c.facing,Quaternion.LookRotation(Flat(player.position-c.origin)+V(0,0,.001f)).eulerAngles.y),-36,36);
            c.head.localRotation=Quaternion.Slerp(c.head.localRotation,Quaternion.Euler(-2+b*1.2f,3*Mathf.Sin(t*.6f)+attention*angle,s*1.6f),Delta*4);
            bool guiding=c.directs&&area=="stock"&&carrying<0;
            float lift=guiding?2f+1.2f*s:speaking?14f+3*s:.5f+1*b;
            if(c.elbow)c.elbow.Bend(guiding?92f+2.8f*s:4f,Delta);
            c.left.localRotation=Quaternion.Euler(-4+2*s,0,4+3*b);
            c.right.localRotation=Quaternion.Slerp(c.right.localRotation,Quaternion.Euler(lift*.48f,2*s,lift*.87f),Delta*5);
        }
        Act(instructor,Task?.kind=="single"||Task?.kind=="multi"||Task?.kind=="identify");
        Act(assistant,Task?.kind=="calibrate"||Task?.kind=="mount"||Task?.kind=="pose");
        if(!robot||Task==null||busy)return;
        for(int i=0;i<4;i++){
            var f=fore[i];if(!f)continue;
            if(Task.kind=="park"||Task.kind=="laser"||Task.kind=="ports"){
                arms[i].localRotation=Quaternion.Slerp(arms[i].localRotation,Quaternion.Euler(15,0,(1.5f-i)*9),Delta*3);
                f.localRotation=Quaternion.Slerp(f.localRotation,Quaternion.Euler(44,0,(i-1.5f)*9),Delta*3);
            }
            if(Task.kind=="dock"&&i==Task.arm)
                f.localRotation=Quaternion.Slerp(f.localRotation,RestArm(i)*Quaternion.Euler(-4*armReach,0,(1.5f-i)*2*armReach),Delta*10);
            else if(Task.kind!="park"&&Task.kind!="laser"&&Task.kind!="ports")f.localRotation=Quaternion.Slerp(f.localRotation,RestArm(i),Delta*6);
        }
    }
    readonly System.Collections.Generic.List<Transform> fixedPieces=new System.Collections.Generic.List<Transform>();
    void ShowAssembly(){
        foreach(var old in fixedPieces)if(old){old.gameObject.SetActive(false);Destroy(old.gameObject);}
        fixedPieces.Clear();
        if(Code!="S03"&&Code!="S04"&&Code!="S05")return;
        FittedDrapes();
        InstalledRig();
    }
}
