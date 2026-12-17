using System;
using System.Collections.Generic;
using UnityEngine;
using static LabAssets;
using static PanelUI;

// Values reproduce the supplied front-panel photographs as a training display.
// They neither prescribe clinical settings nor control an external instrument.
public sealed partial class NursingLab {
    sealed class VisionState {
        public bool power,flow;
        public int mask,menu,volume=1,modeBits;
        public float timerStarted,timerValue;
        public string TimerReadout(){
            int sec=(int)(On(5)?Time.unscaledTime-timerStarted:timerValue);
            return "待机计时     "+(sec/60).ToString("00")+" : "+(sec%60).ToString("00")+(On(5)?"   运行":"   暂停");
        }
        public readonly int[] values={30,30,0,0,0,12,15};
        public bool On(int index)=>(modeBits&(1<<index))!=0;
    }
    struct PanelContact {
        public int key;
        public string caption;
        public Vector3 location;
        public float radius;
    }
    readonly List<PanelContact> visionKeys=new List<PanelContact>();
    void VisionTower(bool live){
        DrawVision(towerDemo,live,false);
    }
    static readonly Vector3 LeadCaptionOffset=V(.012f,-.066f,-.029f),LeadCaptionSize=V(.227f,.052f,.004f);
    static bool OnCaption(Spot item,Ray ray){
        return item.pos.x==RestPoint(0).x&&new Bounds(item.pos+LeadCaptionOffset,LeadCaptionSize).IntersectRay(ray);
    }
    void LeadCaption(int i,bool held){
        // Only a compact nameplate sits under each available plug. There is
        // no additional connector at the other end of the trailing cable.
        var anchor=RestPoint(i)+LeadCaptionOffset;
        var label=Node("Lead caption "+i,stations,anchor);
        assets.Shape(label,Vector3.zero,LeadCaptionSize,held?Pine:Night);
        assets.Shape(label,V(-.108f,0,-.003f),V(.009f,.052f,.002f),CableCoat[i]);
        SurfaceLabel(label,V(.004f,0,-.004f),held?"放回原位":Task.opts[i],.204f,.036f,held?Mint:White);
    }
    readonly TextMesh[] timerDisplays=new TextMesh[2];
    int lastTimerSecond=-1;
    void TickVisionTimer(){
        if(Task?.kind!="wire"||!tower.On(5)||tower.menu!=5)return;
        int second=(int)(Time.unscaledTime-tower.timerStarted);
        if(lastTimerSecond==second)return;
        lastTimerSecond=second;
        foreach(var display in timerDisplays)if(display)display.text=tower.TimerReadout();
    }
    void DrawEnergyPanel(VisionState state,bool visible,Action<int,string,Vector3,float> key){
        int[] ids={0,5,21,7};
        string[] actions={"上层主机电源","待机","设备信息","设置面板"};
        bool lit=visible&&state.power;
        for(int i=0;i<4;i++){
            Vector3 p=V(-.096f+i*.040f,-.082f,-.0177f);
            ShowEnergyGraphic(p,.0198f,.0198f,i,lit&&(i==0||state.On(ids[i])));
            key(ids[i],actions[i],p,.0155f);
        }
        var cell=V(.060f,-.082f,-.0105f);
        Block(cell,V(.0178f,.0104f,.001f),0x485461);
        Block(cell+V(0,.006f,0),V(.005f,.003f,.001f),0xC7D0DD);
        for(int n=-1;n<=1;n++)
            Block(cell+V(n*.0053f,0,-.0007f),V(.0047f,.0086f,.0006f),lit?0x6CEA9C:0x475865);
        key(2,"电池与回路状态",cell,.015f);
        if(!lit)return;
        // Map the live LCD's measured design grid to the interior of the glass,
        // leaving the physical bezel unobstructed. All controls use this map.
        Vector3 LCD(float x,float y)=>V(-.013f+(x-99)*.257f/198f,.019f+(58-y)*.147f/116f,-.016f);
        void Print(string label,float x,float y,float w,float h,int color=White){
            SurfaceLabel(stations,LCD(x,y),label,w*.257f/198,h*.147f/116,color);
        }
        ShowEnergyGraphic(LCD(99,58),.257f,.147f,-1,true,state.On(5)?.61f:state.On(7)?1.23f:1);
        string[] names={"CUT","COAG","LigaSure","Argon"};
        float[] iconX={15,77,116,163},textX={38,96,138,180};
        for(int j=0;j<4;j++){
            int id=j<2?8+j:17+j;
            Print("G"+(j+1),iconX[j],8.4f,13.8f,7.9f,state.On(id)?Mint:White);
            Print(names[j],textX[j],8.5f,j==2?29:22,6.3f,state.On(id)?Mint:Ice);
            key(id,"G"+(j+1)+"   "+names[j],LCD((iconX[j]+textX[j])*.5f,8.5f),.0168f);
            if(state.On(id))Block(LCD(textX[j],14)+Vector3.back*.0006f,V(.026f,.0012f,.0004f),Mint);
        }
        float[] column={25,74,123.8f,173.1f};
        string[] effects={"PURE","FORCED","EFFECT","EFFECT"};
        for(int j=0;j<4;j++){
            float x=column[j];
            bool selected=state.On(10+j);
            string channel="Monopolar "+(1+j/2)+(j%2==0?" CUT":" COAG");
            Print(state.values[j]==0?"– – –":state.values[j].ToString(),x,31.5f,38,state.values[j]==0?11:19.6f,selected?Mint:White);
            Print(j%2==0?"CUT":"COAG",x,54.4f,22,5.3f,0xB9C7C9);
            Print(selected?"READY":effects[j],x,61.9f,32,7.1f,selected?Mint:Ice);
            key(10+j,channel+" 模式",LCD(x,31.5f),.0147f);
            for(int k=0;k<2;k++)
                key(32+j*2+k,channel+(k==0?" −":" +"),LCD(x+(k-.5f)*18.4f,45.4f),.0125f);
        }
        Print(state.On(1)?"BIPOLAR":"STANDBY",83,90,24.6f,5.2f,0xD7FFED);
        if(state.values[4]>0)Print(state.values[4].ToString(),50,89,35,15);
        key(1,"BIPOLAR 触控区",LCD(83,90),.018f);
        for(int j=0;j<2;j++)key(40+j,j==0?"Bipolar −":"Bipolar +",LCD(50.1f+(j-.5f)*18.4f,103),.0125f);
        if(state.menu==6){
            Print(state.volume.ToString(),148.3f,95.25f,14,12,Mint);
            for(int i=0;i<state.volume*3;i++){
                float a=(i+.5f)*Mathf.PI/7;
                var p=LCD(148.3f+Mathf.Sin(a)*14.7f,95.25f-Mathf.Cos(a)*14.7f);
                var unit=Block(p+Vector3.back*.0008f,V(.0072f,.0083f,.0006f),Mint);
                unit.localRotation=Quaternion.Euler(0,0,-a*Mathf.Rad2Deg);
            }
        }
        key(6,"音量环",LCD(148.3f,95.25f),.027f);
    }
    void DrawPanelOverlays(VisionState state,bool feed,bool interactive){
        void Key(int code,string caption,Vector3 pos,float radius){
            if(interactive)visionKeys.Add(new PanelContact{key=code,caption=caption,location=FromBay(pos),radius=radius*VisionBayScale});
        }
        void TextAt(Vector3 p,string name,float width,float height,int color=White){
            SurfaceLabel(stations,p,name,width,height,color);
        }

        var f=ToBay(FlowFace);
        for(int i=0;i<5;i++){
            var pos=ToBay(JackPoint(i));
            var lamp=pos+new[]{V(-.062f,0,-.009f),V(-.062f,0,-.009f),V(.042f,0,-.006f),V(.061f,.031f,.024f),V(.067f,0,-.005f)}[i];
            bool linked=interactive?(state.mask&(1<<i))!=0:feed;
            if(i>2||linked)Collar(stations,lamp,.004f,.004f,linked?Mint:MetalShade);
        }
        var cam=ToBay(CameraFace);
        TextAt(cam+V(.001f,.036f,-.017f),"IMAGE  /  镜头输入",.209f,.02f,Ice);
        var cameraKey=cam+V(.004f,-.015f,-.017f);
        Block(cameraKey,V(.123f,.041f,.013f),feed?Green:Seal);
        TextAt(cameraKey-V(0,0,.008f),"INPUT",.094f,.023f,feed?Mint:White);
        Key(4,"影像输入键",cameraKey,.042f);
        DrawEnergyPanel(state,interactive||feed,Key);
        var flowPower=f+V(-.213f,-.071f,-.018f);
        TextAt(flowPower+V(0,.018f,0),"I",.017f,.014f);
        TextAt(flowPower-V(0,.018f,0),"O",.017f,.014f);
        Collar(stations,flowPower,.004f,.003f,state.flow&&(interactive||feed)?Mint:MetalShade);
        Key(3,"下层主机电源",flowPower,.026f);
        if(state.flow&&(interactive||feed)){
            var panel=f+V(-.019f,.001f,-.015f);
            CutKey(panel,V(.276f,.162f,.002f),0x203861,false);
            CutKey(panel+V(0,.068f,-.002f),V(.274f,.024f,.002f),0x162540,false);
            TextAt(panel+V(-.079f,.069f,-.004f),state.On(14)?"Low Flow":"High Flow",.095f,.016f);
            Key(14,"流量显示模式",panel+V(-.079f,.069f,-.004f),.019f);
            for(int j=0;j<2;j++){
                var col=panel+V(-.044f+j*.099f,-.014f,-.003f);
                TextAt(col+V(-.028f,.059f,-.001f),j==0?"Pressure":"Flow",.076f,.014f,Ice);
                CutKey(col,V(.029f,.08f,.002f),0x0A1D37,false);
                TextAt(col+V(-.033f,-.015f,-.003f),state.On(16)?"0":"3",.034f,.041f);
                var val=col+V(.028f,-.015f,-.002f);
                CutKey(val,V(.023f,.02f,.002f),0xA7DDF3,false);
                TextAt(val-V(0,0,.002f),state.values[5+j].ToString(),.02f,.015f,Ink);
                CutKey(col+V(0,-.015f,-.002f),V(.03f,.004f,.001f),White,false);
                for(int k=0;k<2;k++){
                    var touch=col+V(0,(k-.5f)*.078f,-.002f);
                    CutKey(touch,V(.029f,.016f,.003f),0x87BFD9);
                    TextAt(touch-V(0,0,.002f),k==0?"−":"+",.025f,.017f,Ink);
                    Key(42+j*2+k,(j==0?"Pressure":"Flow")+(k==0?" −":" +"),touch,.016f);
                }
            }
            TextAt(panel+V(-.115f,-.047f,-.004f),"18.0",.039f,.015f);
            var patient=panel+V(-.115f,.012f,-.004f);
            TextAt(patient,state.On(15)?"P2":"P1",.028f,.02f);
            Key(15,"情景标签",patient,.018f);
            var start=panel+V(.115f,-.06f,-.004f);
            Collar(stations,start,.013f,.003f,state.On(16)?Mint:Amber);
            Collar(stations,start-V(0,0,.002f),.009f,.002f,Seal);
            Key(16,"气腹显示启停",start,.02f);
        }
        // A separate low-profile status strip fills the otherwise unused rail.
        if(!interactive)return;
        var strip=ToBay(FeedbackFace);
        TextAt(strip+V(-.261f,0,-.016f),"模拟面板",.116f,.026f,Ice);
        if(state.menu>0){
            string info=state.menu==5?state.TimerReadout():state.menu==6?"音量    "+state.volume:
                state.menu==7?"设置    /    高对比显示":state.menu==21?"电刀主机    /    模拟设备信息":state.menu==2?"负极板    "+(((state.mask&4)!=0)?"已连接":"未连接"):
                "通道   G"+(state.menu>9?state.menu-17:state.menu-7)+"    主机状态";
            TextAt(strip+V(.057f,0,-.016f),info,.485f,.026f,Mint);
            if(state.menu==5)timerDisplays[carrying>=0?1:0]=stations.GetChild(stations.childCount-1).GetComponent<TextMesh>();
        }else for(int i=0;i<LeadCount;i++){
            var at=strip+V(-.145f+i*.103f,0,-.016f);
            TextAt(at,Task.opts[i],.096f,.021f,(state.mask&(1<<i))!=0?Mint:Muted);
        }
        Key(17,"恢复通道总览",strip,.056f);
    }
    void RegisterVisionControls(){
        
        int goal=step!=3?-1:!tower.power?0:!tower.flow?3:18;
        foreach(var key in visionKeys){
            var contact=key;
            bool required=goal==contact.key;
            Add(contact.caption,contact.location,()=>{
                if(carrying>=0){Pop("先接入或归还手中的插头",true);return;}
                int id=contact.key;
                if(id==0)tower.power=required||!tower.power;
                else if(id==3)tower.flow=required||!tower.flow;
                else if(id>=32){
                    int slot=(id-32)/2;
                    tower.values[slot]=Mathf.Clamp(tower.values[slot]+(id%2==0?-1:1),0,99);
                }else{
                    tower.modeBits^=1<<id;
                    if(id==5){
                        if(tower.On(id))tower.timerStarted=Time.unscaledTime-tower.timerValue;
                        else tower.timerValue=Time.unscaledTime-tower.timerStarted;
                    }
                    if(id==6)tower.volume=(tower.volume+1)%5;
                }
                if(id==5||id==6||id==7||id==8||id==9||id==19||id==20||id==21||id==2)
                    tower.menu=tower.On(id)||id==5||id==6?id:0;
                else tower.menu=0;
                LogStep("面板操作   "+contact.caption);
                ResetBoard();Sound(2);Rebuild();
            },required,contact.radius,1.78f);
        }
        foreach(int j in new[]{0,1}){
            string label=j==0?"Monopolar 2":"LigaSure / Bipolar";
            Add("备用口 "+label,FromBay(V(j==0?.2127f:.2167f,j==0?.056f:-.047f,-.023f)),()=>{
                if(carrying>=0)RejectLead(label,"备用接口");
                else Pop("本轮备用接口   "+label);
            },false,.038f,1.78f);
        }
        Add("确认监视器画面",MonitorFace,()=>{
            if(step!=3||!FeedReady){Pop("请先接入五路线缆并确认供电",true);return;}
            LogStep("五路已连接，监视器模拟画面已确认");Finish();
        },goal==18,.19f,1.89f);
    }
}
