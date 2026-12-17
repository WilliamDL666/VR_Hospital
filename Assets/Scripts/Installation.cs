using System;
using System.Linq;
using UnityEngine;
using static LabAssets;
using static PanelUI;

public sealed partial class NursingLab {
    // Device layouts in course.json are exercise fixtures. A part keeps the same
    // mesh/size in its cradle, the learner's grip and the completed assembly.
    static readonly string[] Parts={"fitTube","fitSeal","fitCore"};
    string FitKey(string kind,int id){
        if(kind=="assembly")return Parts[id];
        if(kind=="scope")return "fitScope";
        if(kind=="guard")return "fitCover";
        if(kind=="dock")return "fitBridge";
        return "tool"+(id+1);
    }
    static bool LongTool(string kind)=>kind=="scope"||kind=="mount"||kind=="exchange";
    static float FitScale(string kind)=>kind=="scope"?.475f:LongTool(kind)?.19f:kind=="guard"?1.17f:1f;
    static Quaternion FitAngle(string kind,int id){
        if(kind=="assembly")return Quaternion.Euler(0,id==1?80:85,0);
        if(kind=="dock")return Quaternion.Euler(0,90,0);
        if(LongTool(kind))return Quaternion.Euler(0,0,90);
        return Quaternion.identity;
    }
    static Vector3 MatingPoint(Vector3 p,string kind,int id,bool fixedNow){
        float z=(fixedNow?-.088f:-.119f);
        if(kind=="assembly"&&id!=1)z-=.083f;
        if(kind=="guard")return p+V(fixedNow?-.008f:-.045f,0,-.022f);
        if(LongTool(kind))return p+V(.012f,kind=="scope"?-.094f:-.116f,z-.036f);
        return p+V(0,0,z);
    }
    static Vector3 LatchAt(Vector3 p)=>p+V(.097f,-.065f,-.097f);
    Transform latchRotor,activeKnob;
    Vector3 snapPosition;
    Quaternion snapRotation;
    bool orientItem;
    bool GuardReady{
        get{for(int n=0;n<index;n++)if(tasks[n].kind=="guard")return true;return false;}
    }
    Transform FitObject(Transform parent,string kind,int id,Vector3 pos,Quaternion rot){
        var root=Node("Teaching part "+kind,parent,pos);root.localRotation=rot;
        assets.Piece(FitKey(kind,id),root,kind=="scope"?V(-.015f,.0275f,0):default,FitScale(kind));
        if((kind=="mount"||kind=="exchange")&&id==0&&GuardReady)
            assets.Piece("fitCover",root,V(-.124f,0,0),.87f);
        return root;
    }
    void FitHand(string kind,int id){
        ClearNode(ref carried);
        carried=FitObject(transform,kind,id,default,Quaternion.identity);Follow();
    }
    // Match the approach to the presentation of the same object after hand release.
    void TrackFit(Spot t){
        orientItem=false;
        string k=Task?.kind;
        if(PortPhase&&t.goal){
            orientItem=true;snapPosition=carrying<0?t.pos:PortHub(carrying);
            snapRotation=carrying<0?Quaternion.identity:PortRotation(carrying);
            return;
        }
        if(!t.goal||part==1||!(k=="dock"||k=="assembly"||k=="guard"||LongTool(k)))return;
        if(k=="exchange"&&step==1)return;
        orientItem=true;
        bool placing=carrying>=0;
        bool remove=k=="exchange"&&step==0;
        if(k=="dock"&&!placing){orientItem=false;return;}
        snapPosition=remove?MatingPoint(t.pos,k,0,true):placing?MatingPoint(t.pos,k,carrying,false):t.pos;
        snapRotation=remove||placing?FitAngle(k,Mathf.Max(0,carrying)):Quaternion.identity;
    }
    void AlignGrip(ref Vector3 hand,ref Quaternion angle,float q){
        if(!orientItem)return;
        float f=Mathf.SmoothStep(0,1,Mathf.Clamp01(q*1.55f));
        if(PortPhase&&hasParcel){
            var from=snapPosition+snapRotation*Vector3.right*.133f;
            hand=Vector3.Lerp(hand,Vector3.Lerp(from,snapPosition,Mathf.SmoothStep(0,1,Mathf.Clamp01((q-.64f)/.36f))),f);
        }else hand=Vector3.Lerp(hand,snapPosition+V(0,0,-.115f*(1-q)),f);
        angle=Quaternion.Slerp(angle,snapRotation,f);
    }
    void AnimateFitting(Spot target,float t){
        if(Task?.kind=="drape"){AnimateDrape(target,t);return;}
        if(!target.goal)return;
        if(activeKnob&&Task?.kind=="dock"&&carrying<0&&part==0)
            activeKnob.localPosition=target.pos+V(0,0,.013f*t);
        if(!fixture||part!=1)return;
        float a=Mathf.SmoothStep(0,1,t);
        fixture.localPosition=fixturePosition+(Task?.kind=="guard"?V(.037f*a,0,0):V(0,0,.031f*a));
        if(latchRotor)latchRotor.localRotation=Quaternion.Euler(0,0,90f*(.68f+.32f*a));
    }
    void PrintedTag(Vector3 p,string text,float w,int c=Slate){
        Block(p,V(w,.048f,.009f),c);
        SurfaceLabel(stations,p+V(0,0,-.0052f),text,w-.008f,.041f,White);
    }
    void InstrumentTray(Vector3 p,string name,int id,bool empty){
        Tray(p,Ports[id%4]);
        Block(p+V(0,-.062f,0),V(.287f,.007f,.195f),0x84B9C0);
        PrintedTag(p+V(0,-.053f,-.123f),name,.269f);
        for(int side=-1;side<=1;side+=2){
            float span=Task.kind=="guard"?.018f:Task.kind=="assembly"&&id==1?.008f:.078f;
            var foot=p+V(side*span,-.046f,0);
            Block(foot,V(.016f,.042f,.055f),0x68838D);
            Block(foot+V(0,.021f,0),V(.017f,.011f,.058f),empty?0x4D666D:Green);
            for(int z=-1;z<=1;z+=2)Block(foot+V(0,.028f,.026f*z),V(.017f,.022f,.008f),Green);
        }
    }
    // Keep actual completed housings and instruments on the selected arms,
    // including the removed / returned state while replacing the old tool.
    int MountedId(int arm){
        for(int n=index-1;n>=0;n--){
            var t=tasks[n];
            if(t.kind=="exchange"&&arm==2)return t.answer[0];
            if(t.kind=="scope"&&t.answer[0]==arm)return -2;
            if(t.kind=="mount"&&t.arm==arm)return t.answer[0];
        }
        return -1;
    }
    void InstalledRig(){
        if(Code!="S04"&&Code!="S05"||Task.kind=="armset"||Task.kind=="dock"||Task.kind=="assembly")return;
        for(int i=0;i<4;i++){
            var p=ArmPort(i);
            if(UnusedArm(i)){StandbyPort(i);continue;}
            int id=MountedId(i);
            if(Renal&&Code=="S05"&&only!=""&&id==-1){
                int first=Retro?1:0;
                id=i==first?1:i==first+1?-2:0;
            }
            if(Task.kind=="exchange"&&i==2)id=step==0?0:-1;
            bool pendingHere=part==1&&((Task.kind=="mount"&&Task.arm==i)||(Task.kind=="scope"&&Task.answer[0]==i)||(Task.kind=="exchange"&&step==2&&i==2));
            ControlHousing(p+V(0,.277f,-.04f),i,true);
            ArmSocket(p,i,id!=-1||pendingHere,id!=-1);
            if(id==-1){
                if(!pendingHere)FitObject(stations,"dock",0,MatingPoint(p,"dock",0,true),FitAngle("dock",0));
                continue;
            }
            string kind=id==-2?"scope":"mount";
            FitObject(stations,kind,id,MatingPoint(p,kind,id,true),FitAngle(kind,id));
            LockHardware(LatchAt(p),true);
        }
    }
    void Transfer(string desc,string[] names,int take,int slot,int slots,bool tool){
        string kind=Task.kind;
        bool assembly=kind=="assembly",guard=kind=="guard",dock=kind=="dock",staged=part==1;
        var source=Basket(take,names.Length);
        string position=guard?Task.opts[slot]:assembly?(slot+1)+" 号卡槽":(slot+1)+" 号臂";
        string name=kind=="scope"?"30° 内窥镜":names[take];
        string low=assembly?"组装台":guard?"支架":"机械臂";
        if(staged)objective=(exam?"部件已就位":position+" 已就位")+"，按住琥珀色锁柄固定";
        else if(carrying<0)objective=dock?"启用 "+names[take]+"，按住上方控制钮":exam?desc+"    取件":(tool?"从器械车取":"从台车取")+" "+name;
        else objective=exam?"对准对应接收位，放入后固定":dock?"将连接环对准 "+position+" 下方的接口":name+"   →   "+(guard?low+"上的":"")+position;
        if(!dock){
            CartBase();
            for(int j=0;j<names.Length;j++){
                int k=j;
                var p=Basket(j,names.Length);
                bool empty=assembly&&j<step||tool&&AlreadyMounted(j)||j==take&&(carrying>=0||staged);
                InstrumentTray(p,names[j],j,empty);
                if(empty)continue;
                FitObject(stations,kind,j,p,Quaternion.identity);
                if(carrying<0&&!staged)Add(names[k],p,()=>{
                    if(k!=take){Error("与当前任务不匹配，物品已留在原托架");return;}
                    carrying=k;Rebuild();Pop("已拿取   "+names[k]);
                },k==take,.137f,1.72f);
            }
            if(carrying>=0&&!staged){
                FitHand(kind,take);ReturnTo("归还 "+names[take],source);
            }
        }else{
            for(int i=0;i<4;i++){
                int k=i;var p=ArmPort(i)+V(0,.277f,-.04f);
                if(UnusedArm(i)){StandbyPort(i);continue;}
                ControlHousing(p,i,i<take||carrying==i||staged&&i==take);
                if(i==take)activeKnob=stations.GetChild(stations.childCount-1);
                if(carrying<0&&!staged)Add(names[i]+" 控制钮",p,()=>{
                    if(k!=take){Error("臂编号或锁定状态不符");return;}
                    carrying=k;Rebuild();Pop(names[k]+" 已启用，连接环就绪");
                },i==take,.117f,2.47f,.38f);
                else if(carrying==i)ReturnTo("复位控制钮",p,null,.111f);
            }
            if(carrying>=0&&!staged){FitHand(kind,take);}
        }
        for(int i=0;i<slots;i++){
            int k=i;
            var p=assembly?V((i-1)*.42f,1.586f,-1.43f):guard?V((i%4-1.5f)*.373f,1.485f+.231f*(i/4),-1.33f):ArmPort(i);
            if(!guard&&!assembly&&UnusedArm(i))continue;
            bool seated=staged&&i==slot;
            bool locked=assembly&&i<step||dock&&i<take;
            if(assembly||guard){
                if(!guard||i<4)Block(p+V(.09f*(guard?1:0),guard?-.044f:-.163f,.068f),V(.042f,guard?.596f:.41f,.061f),Alloy);
                if(i==0)Block(p+V(guard?.56f:.42f,-.32f,.101f),V(guard?1.41f:1.14f,.042f,.101f),MetalShade);
            }
            if(guard){
                var stand=p+V(.096f,0,.044f);
                Block(stand,V(.345f,.175f,.015f),MetalShade);
                Block(stand+V(0,-.009f,-.010f),V(.331f,.118f,.009f),0xD7EFF0);
                Block(stand+V(0,-.051f,-.058f),V(.344f,.018f,.112f),Alloy);
                foreach(float dx in new[]{.043f,.176f}){
                    var foot=p+V(dx,-.025f,-.022f);
                    Block(foot,V(.013f,.036f,.034f),Green);
                    Block(foot+V(0,.016f,0),V(.013f,.008f,.04f),Slate);
                }
                Piece("tool"+(i+1),p+V(.115f,0,-.022f),.169f);
                PrintedTag(p+V(.096f,.066f,.028f),Task.opts[k],.333f);
            }else if(assembly)AssemblySocket(p,i,seated||locked,locked);
            else if(dock)ArmSocket(p,i,seated||locked,locked);
            var lockPoint=LatchAt(p);
            if(locked||seated){
                int obj=seated?take:i;
                var item=FitObject(stations,kind,obj,MatingPoint(p,kind,obj,locked),FitAngle(kind,obj));
                LockHardware(lockPoint,locked);
                if(seated){SetFixture(item);latchRotor=stations.GetChild(stations.childCount-1);}
            }
            string tag=guard?Task.opts[k]:assembly?(k+1)+" 号卡槽":(k+1)+" 号臂";
            if(seated){
                Add("固定 "+tag,lockPoint,()=>{
                    if(guard)LogSupply(16,0);
                    LogStep(desc+"  /  "+names[take]+"  /  "+tag+"已固定");
                    Sound(2);
                    if(assembly){
                        step++;part=0;Rebuild();
                        if(PortPhase){Pop("鞘卡组装完成，取走成品到患者床旁");return;}
                    }
                    else Finish();
                    if(page==Page.Work)Pop("锁定完成    "+tag+"   ·   "+names[take]);
                },true,.111f,2.58f,.65f);
            }else if(carrying>=0||!staged)Add(tag,p,()=>{
                if(carrying!=take){Error("先完成取件或解锁");return;}
                if(k!=slot){Error("接收位置不符，物品仍在手中");return;}
                carrying=-1;part=1;Rebuild();Pop("已对位，尚未锁定");
            },i==slot&&carrying>=0,guard?.126f:.152f,2.58f);
        }
    }
}


