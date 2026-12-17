using System;
using System.Linq;
using System.Collections;
using UnityEngine;
using static PanelUI;
using static LabAssets;

public sealed partial class NursingLab {
    static readonly int[] Ports={0x27C4DA,0xF1B749,0x67C677,0xA796EF};
    void Module(){
        var q=Task;
        objective=q.prompt;
        switch(q.kind){
            case "cart": Stock();break;
            case "identify":Identify();break;
            case "drape":DressArms();break;
            case "assembly":
                if(PortPhase){PortPlacement();break;}
                int component=q.answer[step];
                string task="组装 "+(step+1)+" / "+q.answer.Length;
                Transfer(exam?task:task+"   "+q.opts[component],q.opts,component,component,3,false);break;
            case "armset":ArmSelection();break;
            case "dock":
                Transfer("对接 "+q.opts[q.arm],q.opts,q.arm,q.arm,4,false);break;
            case "scope":
                Transfer("放置 30° 内窥镜",new[]{"内窥镜"},0,q.answer[0],4,false);break;
            case "calibrate":case "hold":ScopeHandle();break;
            case "motion":
                int requested=q.answer[0];
                objective="操作面板，收放"+q.opts[requested];
                ConsoleSwitch(q.opts,requested);break;
            case "guard":
                Transfer("安装尖端保护器",new[]{"保护器"},0,q.answer[0],q.opts.Length,false);break;
            case "mount":
                Transfer(exam&&Renal?"为 "+(q.arm+1)+" 号臂配装器械":q.opts[q.answer[0]]+"  →  "+(q.arm+1)+" 号臂",q.opts,q.answer[0],q.arm,4,true);break;
            case "exchange": Exchange();break;
            case "multi":case "single":
                if(step==0){objective=Renal?"肾部分切除术    走近考核员领取术中配合问题":"走近模拟考核员，开始术中配合问答";Add("考核员",V(1.97f,1.49f,.82f),()=>{step=1;Rebuild();},true,.4f);}
                else if(step==2)HandOff();else Knowledge();
                break;
            case "wire":
                if(!exam&&q.answer[0]==0&&carrying<0&&step==0)Sound(2);
                ConnectCable();break;
            case "pose":case "region":case "side":
                OperatorScreen();break;
            case "position":PositionRenal();break;
            case "ports":RenalPorts();break;
            case "park": Park();break;
            case "laser":Alignment();break;
            default:throw new Exception("Missing interaction "+q.kind);
        }
        ui.CursorMark();
    }
    void ConsoleSwitch(string[] names,int correct){
        var control=V(1.67f,1.26f,-1.52f);
        Piece(Task.kind=="motion"?"armPanel":"videoPanel",control);
        for(int i=0;i<names.Length;i++){
            int k=i;var p=control+V(.36f*(i-1),0,-.107f);
            Block(p,V(.302f,.224f,.044f),0x456078);
            Block(p-V(0,0,.024f),V(.281f,.195f,.021f),0x1A3B52);
            var knob=Block(p-V(0,0,.045f),V(.149f,.017f,.149f),0x9AB2BF,PrimitiveType.Cylinder);
            knob.rotation=Quaternion.Euler(90,0,0);
            var key=Block(p-V(0,0,.064f),V(.116f,.013f,.116f),Ports[i],PrimitiveType.Cylinder);
            key.rotation=knob.rotation;controlButtons[i]=key;
            SurfaceLabel(stations,p+V(0,0,-.077f),(i+1).ToString(),.078f,.076f,Ink);

            for(int notch=0;notch<7;notch++){
                float a=(-60+20*notch)*Mathf.Deg2Rad;
                var tick=Block(p+V(.086f*Mathf.Sin(a),.086f*Mathf.Cos(a),-.042f),V(.003f,.011f,.003f),Ice);
                tick.localRotation=Quaternion.Euler(0,0,-a*Mathf.Rad2Deg);
            }
            for(int j=0;j<=i;j++)Block(p+V(.098f,.049f-j*.027f,-.038f),V(.018f,.008f,.009f),White);
            Add(names[k],p,()=>{if(k!=correct){Error("请核对操作键");return;}if(Task.kind=="motion")StartMotion();else Finish();},k==correct,.156f,1.82f,Task.kind=="hold"?.7f:0);
        }
    }
    Transform pushGrip;
    Transform[] controlButtons=new Transform[3];
    Vector3 beforeMotion;float motionElapsed;
    void StartMotion(){beforeMotion=player.eye.transform.forward;motionElapsed=0;Sound(3);busy=true;phaseStart=Time.unscaledTime;pending=Task.answer[0]+1;Pop("正在收放机械臂");}
    void Animate(){
        if(Task?.kind=="laser")UpdateAlignment();
        if(Task?.kind=="position")RenalPositionTick();
        if(IsPushing&&robot){
            var facing=Flat(player.eye.transform.forward).normalized;
            robot.localRotation=Quaternion.Euler(0,180,0);
            robot.localPosition=Vector3.Lerp(robot.localPosition,Flat(player.position)+facing*1.32f+V(-.78f,0,1.315f),1-Mathf.Exp(-Delta*11));
        }
        if(!busy||!robot)return;
        motionElapsed+=Delta;
        float u=Mathf.Clamp01((recording?motionElapsed:Time.unscaledTime-phaseStart)/1.68f);
        var foot=Flat(player.position);
        float pan=Mathf.SmoothStep(0,1,Mathf.Min(u,1-u)*3.5f);
        var dir=Vector3.Slerp(beforeMotion,(V(.32f,1.923f,-.09f)-player.position).normalized,pan);
        if(!player.vr)player.Place(foot,foot+V(0,1.62f,0)+dir);
        for(int i=0;i<4;i++){
            var target=pending==1?arms[i]:fore[i];float eased=Mathf.SmoothStep(0,1,u);
            float amount=Mathf.Pow(Mathf.Sin(Mathf.PI*eased),2);
            target.localRotation=(pending==1?Quaternion.identity:RestArm(i))*Quaternion.Euler((pending==2?38:-16)*amount,0,(1.5f-i)*24f*amount);
        }
        if(u>=1){busy=false;pending=0;Sound(2);Finish();}
    }
    void Choices(string[] names,Action<int> choose,int selected=-1,bool wide=false){
        if(player.locked)player.SetLock(false);
        ui.StartChoices(names.Length);
        int width=wide?380:363;int start=wide?123:158;
        ui.Panel(817,start-14,width+40,names.Length*58+27,Night,.94f);
        for(int j=0;j<names.Length;j++){
            int i=j;
            bool marked=i==selected||Task.kind=="multi"&&selections.Contains(i);
            var key=ui.Tile(837,start+j*58,width,48,()=>choose(i),marked?Mint:Slate,.98f);
            ui.Tag((i+1).ToString(),12,13,30,marked?Ink:Mint,key);
            ui.Label(names[i],58,0,width-71,47,18,marked?Ink:White,marked,TextAnchor.MiddleLeft,key);
        }
    }
    void Knowledge(){
        var q=Task;objective=q.prompt;
        if(q.kind=="multi"){
            Choices(q.opts.Select((name,i)=>(selections.Contains(i)?"已选   ":"")+name).ToArray(),i=>{
                if(!selections.Add(i))selections.Remove(i);Rebuild();
            });
            ui.Button("提交所选",837,484,363,55,()=>{
                if(selections.Count==0){Pop("请先选择",true);return;}
                LogStep("多选提交   "+String.Join("、",selections.OrderBy(i=>i).Select(i=>q.opts[i])));
                step=2;part=0;Rebuild();
            },Green);
        }else Choices(q.opts,i=>{
            if(Renal)LogStep("题目   "+q.prompt);
            LogStep("单选提交   "+q.opts[i]);
            if(Renal&&!exam)LogStep("本题参考   "+q.opts[q.answer[0]]);
            Finish(i==q.answer[0]);
        });
    }
}
