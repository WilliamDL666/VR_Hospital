using UnityEngine;
using static PanelUI;
using static LabAssets;

public sealed partial class NursingLab {
    void OperatorScreen(){
        if(Task.kind!="pose"){PlatformScreen();return;}
        var p=V(1.042f,1.216f,-1.368f);
        Block(V(p.x,p.y*.5f,p.z+.064f),V(.072f,p.y,.072f),Alloy);
        Block(V(p.x,.362f,p.z+.064f),V(.094f,.634f,.094f),MetalShade);
        Block(V(p.x,.681f,p.z+.064f),V(.102f,.021f,.102f),Green);
        Block(V(p.x,.079f,p.z+.064f),V(.42f,.042f,.26f),MetalShade);
        for(int i=-1;i<=1;i+=2)for(int j=-1;j<=1;j+=2)
            Block(V(p.x+i*.178f,.039f,p.z+.064f+j*.10f),V(.048f,.039f,.048f),Ink,PrimitiveType.Cylinder);
        Block(p+V(0,-.098f,.04f),V(.12f,.085f,.083f),MetalShade);
        DrawStandardDisplay(p);
        if(step==0){
            objective="走近床旁控制板，打开体位预览";
            Add("打开床旁控制板",p,()=>{step=1;Rebuild();},true,.281f,1.64f);
        }else if(step==1){
            objective=Renal?Task.prompt:"在床边控制板预览体位，再确认当前方案";
            Choices(Task.opts,i=>{pose=i;Rebuild();},pose);
            if(pose>=0)ui.Button("确认体位",837,456,353,54,()=>{part=pose+1;step=2;Rebuild();},Green);
        }else{
            objective="已选 "+Task.opts[part-1]+"   按住屏幕确认，或选择重新设置";
            Add("应用设置",p,()=>{
                LogStep("床旁控制板  /  "+Task.opts[part-1]);
                bool correct=part-1==Task.answer[0];
                if(Renal&&!correct){
                    step=1;part=0;pose=-1;
                    Rebuild();Error("设置与本病例不符，请重新选择");return;
                }
                Finish(correct);
            },true,.251f,1.62f,.32f);
            ui.Button("重新设置",926,140,244,49,()=>{step=1;part=0;Rebuild();},Ink,18);
        }
    }
    void DrawStandardDisplay(Vector3 p){
        Block(p,V(.45f,.29f,.056f),MetalShade);
        Block(p-V(0,0,.031f),V(.419f,.256f,.015f),Ink);
        for(int i=0;i<Task.opts.Length;i++){
            float h=.084f-.049f*i;
            bool selected=step>0&&pose==i;
            Block(p+V(0,h,-.042f),V(.353f,.036f,.007f),selected?Green:0x25536B);
            Block(p+V(-.141f,h,-.048f),V(.029f,.017f,.003f),selected?Mint:Ice);
            if(Renal)SurfaceLabel(stations,p+V(0,h,-.049f),Task.opts[i],.224f,.031f,White);
        }
        var ok=p+V(.14f,-.102f,-.053f);
        Block(ok,V(.08f,.023f,.013f),step==2?Amber:Mint);
    }
    bool IsPushing=>Task?.kind=="park"&&step==1;
    static readonly Vector3[] ParkingSites={V(0,.08f,2.575f),V(-1.729f,.08f,-.814f),V(0,.08f,-2.84f),V(1.699f,.08f,-.814f)};
    void Park(){
        int site=Task.answer[0];
        if(step==0){
            objective="靠近平台车，握住移动把手";
            PlaceRenalCart(false);
            var grab=RenalConsole+V(0,-.148f,0);
            Piece("gripBar",grab);
            MountPendant(stations,grab+V(0,.264f,.171f),.355f,12);
            {
                // The two supports meet the existing sockets on the rear of gripBar.
                for(int sign=-1;sign<=1;sign+=2){
                    var mount=grab+V(sign*.211f,-.041f,.316f);
                    Block(mount+V(0,0,.245f),V(.076f,.071f,.50f),Alloy);
                    Block(mount+V(0,0,.40f),V(.096f,.095f,.193f),MetalShade);
                }
                Block(grab+V(0,-.041f,.794f),V(.538f,.141f,.08f),MetalShade);
            }
            Add("握住把手",grab,()=>{step=1;Rebuild();},true,.41f,1.88f,.34f);
        }else if(step==1){
            objective=exam?"推动平台车至病例指定位置，按住对应地标":"推车到"+Task.opts[site]+"绿色区域，按住地标完成停靠";
            pushGrip=Piece("gripBar",default,.72f);
            MountPendant(pushGrip,V(-.431f,.171f,.154f),.221f,12);
            assets.Shape(pushGrip,V(-.418f,.029f,.155f),V(.044f,.137f,.043f),MetalShade);
            for(int j=0;j<ParkingSites.Length;j++){
                int k=j;
                var p=ParkingSites[k];
                bool highlight=!exam&&k==site;
                Block(p,V(1.16f,.05f,.76f),highlight?Green:MetalShade);
                for(int i=-1;i<=1;i+=2)Block(p+V(i*.55f,.03f,0),V(.064f,.04f,.76f),highlight?Mint:Ice);
                RenalParkingLabel(p,Task.opts[k],highlight);
                Add(Task.opts[k]+"停靠区",p,()=>{
                    if(k!=site){Error("停车位置与任务不符");return;}
                    step=2;Rebuild();
                },k==site,.519f,1.58f,.36f);
            }
        }else{
            objective="平台车已停靠，按住车体下方制动钮";
            PlaceRenalCart(true);
            var brake=ParkingSites[site]+V(.085f,.784f,-.713f);
            MountPendant(stations,brake+V(0,.524f,.152f),.345f,12);
            Block(brake+V(0,0,.091f),V(.31f,.246f,.106f),MetalShade);
            Block(brake+V(0,0,.296f),V(.107f,.103f,.36f),Alloy);
            PrintedTag(brake+V(0,.146f,.043f),"制动",.246f);
            Collar(stations,brake,.102f,.069f,Ink);
            Collar(stations,brake-V(0,0,.045f),.077f,.022f,Amber);
            Add("制动钮",brake,()=>{Sound(2);Finish();},true,.158f,1.62f,.44f);
        }
    }
}
