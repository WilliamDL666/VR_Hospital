using UnityEngine;
using static LabAssets;
using static PanelUI;

public sealed partial class NursingLab {
    // These are world coordinates of the training equipment, not anatomical landmarks.
    static readonly Vector3 RenalConsole=V(-2.22f,1.431f,-3.87f);
    void PlaceRenalCart(bool parked){
        bool flank=parked&&Renal;
        robot.localRotation=Quaternion.Euler(0,flank?90f:180f,0);
        robot.localPosition=parked?Flat(ParkingSites[flank?3:2])-(robot.localRotation*V(0,0,1.315f)):V(RenalConsole.x,0,-1.5f);
    }
    bool RenalPlatformObstacle(Vector3 p){
        string kind=Task?.kind;
        if(kind==null||IsPushing)return false;
        bool Inside(Vector3 point,Vector3 at,float w,float d)=>
            Mathf.Abs(point.x-at.x)<w&&Mathf.Abs(point.z-at.z)<d;
        bool Blocked(Vector3 at,float w,float d)=>
            Inside(p,at,w,d)&&!Inside(player.position,at,w,d);
        if(kind=="region"||kind=="side"||kind=="park"&&step==0)
            return Blocked(RenalConsole+V(0,0,.60f),.82f,.92f);
        return Renal?Blocked(ParkingSites[3],.83f,.82f):Blocked(ParkingSites[2],.80f,.667f);
    }
    void RenalParkingLabel(Vector3 p,string caption,bool lit){
        var root=Node("Bedside bay",stations,p+V(0,.03f,0));
        root.localRotation=Quaternion.Euler(90,0,0);
        assets.Shape(root,default,V(.95f,.275f,.009f),lit?Pine:Ink);
        SurfaceLabel(root,V(0,0,-.005f),caption,.815f,.179f,White);
    }

    // The circulating nurse verifies the already fitted abdominal ports. Keep
    // this small reader attached to the bed rail and clear of the working area.
    Vector3 BedsideReader(bool ready){
        var at=V(-.631f,1.152f,-1.024f);
        Block(at+V(.100f,-.254f,0),V(.259f,.061f,.103f),MetalShade);
        Block(at+V(.035f,-.145f,0),V(.046f,.220f,.049f),Alloy);
        Block(at+V(.035f,-.041f,0),V(.093f,.081f,.077f),MetalShade,PrimitiveType.Sphere);
        var panel=Node("Bedside verification",stations,at);
        panel.localRotation=Quaternion.Euler(42,58,0);
        assets.Shape(panel,V(0,0,.024f),V(.36f,.236f,.043f),MetalShade);
        assets.Shape(panel,default,V(.343f,.219f,.014f),Ink);
        SurfaceLabel(panel,V(0,.077f,-.008f),"鞘卡固定   "+step+" / "+Task.answer.Length,.309f,.039f,Ice);
        for(int i=0;i<Task.answer.Length;i++){
            var p=V(.103f*(i-1),.022f,-.011f);
            bool done=i<step;
            assets.Shape(panel,p,V(.092f,.048f,.009f),done?Green:Slate);
            SurfaceLabel(panel,p-V(0,0,.005f),(Task.answer[i]+1)+(done?" 已核":" 号"),.085f,.027f,done?Mint:Muted);
        }
        var key=V(0,-.059f,-.017f);
        assets.Shape(panel,key,V(.297f,.071f,.024f),ready?Green:MetalShade);
        SurfaceLabel(panel,key-V(0,0,.013f),ready?"按住复核":"待复核",.262f,.047f,White);
        return panel.TransformPoint(key);
    }
    void RenalPorts(){
        PlaceRenalCart(true);
        var order=Task.answer;
        bool ready=step>=order.Length;
        int next=ready?-1:order[step];
        objective=ready?"三件鞘卡均已确认，按住床边复核键提交":
            (exam?"按编号逐一确认腹部鞘卡固定":"瞄准腹部 "+Task.opts[next]+" 鞘卡手柄，按住确认固定")+
            "    "+step+" / "+order.Length;
        for(int j=0;j<order.Length;j++){
            int arm=order[j];
            bool done=j<step;
            string label=Task.opts[arm]+" 鞘卡";
            var head=PortHead(arm);
            Add("确认 "+label+" 固定",head,()=>{
                if(done){Error("这件鞘卡已经确认，请核对编号");return;}
                if(arm!=next){Error("确认顺序有误，请核对鞘卡编号");return;}
                step++;Sound(2);Rebuild();
                Pop(label+" 固定已确认    "+step+" / "+order.Length);
            },arm==next,.053f,1.68f,.32f);
        }
        var check=BedsideReader(ready);
        Add("床边复核",check,()=>{
            if(!ready){Error("还有鞘卡未确认，暂不能提交");return;}
            Sound(2);Finish();
        },ready,.111f,1.77f,.46f);
    }
}

