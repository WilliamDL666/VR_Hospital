using System;
using System.Linq;
using UnityEngine;
using static PanelUI;
using static LabAssets;

// Simulation fixtures. The map, command order and scores come from course.json.
public sealed partial class NursingLab {
    Transform fixture;
    Vector3 fixturePosition,fixtureScale;
    Quaternion fixtureAngle;
    static readonly Vector3 CartOrigin=V(0,0,-2.07f);
    static Vector3 Basket(int slot,int count){
        int cols=Mathf.Min(count,4);
        return CartOrigin+V((slot%cols-(cols-1)*.5f)*.318f,1.319f+.226f*(slot/4),-.195f+.217f*(slot/4));
    }
    static Vector3 ArmPort(int i)=>ImportedCart.Socket(i);
    void CartBase(){
        Piece("bodyCart",CartOrigin,1.34f);
    }
    void Tray(Vector3 p,int color){
        if(p.y>1.5f){
            for(int i=-1;i<=1;i+=2)
                Block(p+V(.125f*i,-.198f,.058f),V(.017f,.234f,.019f),MetalShade);
        }
        Block(p+V(0,-.082f,0),V(.311f,.014f,.224f),0xA1B8C4);
        Block(p+V(0,-.071f,0),V(.292f,.009f,.207f),0xD9E7EC);
        Block(p+V(0,-.07f,-.109f),V(.307f,.023f,.009f),color);
    }
    // All return paths are bound to the source of the current object.
    void ReturnTo(string name,Vector3 home,Action extra=null,float radius=.135f){
        Add(name,home,()=>{
            carrying=-1;
            extra?.Invoke();Rebuild();Pop("已归还原物，未提交");
        },false,radius,1.72f);
        returnPoint=targets[targets.Count-1];
    }
    void HoldModel(string key,float scale){
        ClearNode(ref carried);
        carried=Node("Held "+key,transform);
        assets.Piece(key,carried,default,scale);
        Follow();
    }
    void SetFixture(Transform t){
        fixture=t;fixtureAngle=t.localRotation;fixtureScale=t.localScale;fixturePosition=t.localPosition;
    }
    void Identify(){
        int id=int.Parse(Task.model.Substring(1));
        ArrangeSamples();
        var tool=V(2.54f,1.154f,.48f);
        // The upper rotating spindle sits above the table. Each cradle supports the shaft.
        var dock=step==1?tool+V(-.23f,.19f,0):tool;
        Block(V(dock.x,.972f,dock.z),V(.863f,.026f,.185f),MetalShade);
        Block(V(dock.x,.99f,dock.z),V(.84f,.011f,.163f),0xB8E3E1);
        foreach(float offset in new[]{-.229f,.165f}){
            float h=dock.y-1.011f;
            Block(V(dock.x+offset,.99f+.5f*h,dock.z),V(.028f,h,.031f),Alloy);
            Collar(stations,dock+V(offset,-.026f,0),.031f,.064f,Green);
        }
        if(step==0){
            objective="到器械识别台，拿起托盘上的器械";
            Piece(ReferenceKey(id),tool,1.32f);
            if(!exam){
                ui.Button("器械图谱   15 种",38,172,218,48,()=>ShowInstrument(1,false,true),Green,19);
                ui.Button("附件自测   不计分",38,232,218,48,()=>ShowInstrument(9,false,true,true),Ice,18);
                ui.Button("器械台近景",38,292,218,48,()=>ShowScopeTable(),Ice,18);
            }
            Add("拿起待识别器械",tool,()=>{step=1;turnAngle=0;Rebuild();},true,.49f,1.55f);
        }else if(step==1){
            objective="观察器械末端，选择名称。作答后须放回原处";
            inspection=Piece(ReferenceKey(id),dock,1.48f);
            Choices(Task.opts,i=>{LogStep("识别作答   "+Task.opts[i]);part=i+1;step=2;Rebuild();},-1,true);
            ui.Button(player.vr?"放大末端":"放大末端    I",38,123,210,48,()=>InspectTip(id),Green,19);
        }else{
            objective="答案已锁定。把器械放回识别台的托盘";
            HoldModel(ReferenceKey(id),.85f);
            Add("归还器械",tool,()=>Finish(part-1==Task.answer[0]),true,.4f,1.59f);
        }
    }

    bool AlreadyMounted(int i){
        for(int n=0;n<index;n++){
            var t=tasks[n];
            if(t.kind=="mount"&&t.answer[0]==i)return true;
        }
        return Task.kind=="exchange"&&i==0;
    }
    void Exchange(){
        var old=ArmPort(2);
        var bin=V(-1.07f,1.177f,-2.31f);
        Block(bin+V(0,-.605f,0),V(.055f,1.05f,.055f),MetalShade);
        Block(V(bin.x,.045f,bin.z),V(.286f,.09f,.186f),Alloy);
        Tray(bin,Amber);
        if(step==0){
            objective="医嘱    更换 3 号臂器械，先取下原件";

            for(int i=0;i<4;i++){
                int k=i;
                Add("取下 "+(k+1)+" 号臂器械",ArmPort(i),()=>{
                    if(k!=2){Error("臂编号不符");return;}
                    step=1;carrying=0;Rebuild();
                },k==2,.19f,2.5f,.3f);
            }
        }else if(step==1){
            objective="将原器械放到台车左侧的回收托盘";
            FitHand("exchange",0);
            ReturnTo("原件复位",old,()=>step=0,.16f);
            Add("回收原器械",bin,()=>{step=2;carrying=-1;Rebuild();},true,.235f,1.64f);
        }else{
            Piece("tool1",bin,.185f);
            Transfer("更换 "+Task.opts[Task.answer[0]],Task.opts,Task.answer[0],2,4,true);
        }
    }
    static readonly string[] SupplyModels={"M002","M001","M024","M003","M022"};
    void HandOff(){
        // Only the learner's submitted choices are transferred. No answer is identified on the tray.
        CartBase();
        int[] chosen=selections.OrderBy(n=>n).ToArray();
        int selectedId=chosen[part];
        objective="递送已选物品   "+(part+1)+" / "+chosen.Length+"    "+(carrying<0?"从台车拿取 ":"交给考核员 ")+Task.opts[selectedId];
        for(int n=part;n<chosen.Length;n++){
            int k=chosen[n];
            var p=Basket(n,chosen.Length);
            Tray(p,Alloy);
            if(k==carrying){
                HoldModel(SupplyModels[k],.54f);ReturnTo("归还 "+Task.opts[k],p);
            }else{
                Piece(SupplyModels[k],p,.61f);
                if(carrying<0)Add(Task.opts[k],p,()=>{
                    if(k!=selectedId){Pop("请按提交清单顺序递送",true);return;}
                    carrying=k;Rebuild();
                },k==selectedId,.137f,1.72f);
            }
        }
        if(carrying<0)return;
        var hand=V(1.895f,1.178f,.517f);
        Block(hand+V(0,-.602f,0),V(.037f,1.053f,.037f),MetalShade);
        Block(V(hand.x,.035f,hand.z),V(.249f,.07f,.19f),Alloy);
        Tray(hand,Mint);
        Add("交给考核员",hand,()=>{
            LogStep("交接   "+Task.opts[selectedId]);
            carrying=-1;
            if(++part==chosen.Length)Finish(selections.SetEquals(Task.answer));
            else Rebuild();
        },true,.286f,1.56f,.22f);
    }
}
