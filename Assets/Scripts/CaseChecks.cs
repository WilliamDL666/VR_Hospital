using System;
using System.Collections;
using System.IO;
using System.Linq;
using UnityEngine;

public sealed partial class NursingLab {
    IEnumerator CheckCases(){
        Application.logMessageReceived+=(m,stack,type)=>{if(type==LogType.Exception)Application.Quit(6);};
        Directory.CreateDirectory(CaptureDir);
        void Must(bool ok,string message){if(!ok)throw new InvalidOperationException("Case check "+message);}
        yield return null;
#if !UNITY_ANDROID
        var config=UnityEngine.InputSystem.InputSystem.settings;
        var background=config.backgroundBehavior;
        config.backgroundBehavior=UnityEngine.InputSystem.InputSettings.BackgroundBehavior.IgnoreFocus;
        var mouse=UnityEngine.InputSystem.InputSystem.AddDevice<UnityEngine.InputSystem.Mouse>();
        LabInput.replayMouse=mouse;
        try{
            IEnumerator Tap(float x,float y){
                var p=new Vector2(Screen.width/2f,Screen.height/2f)+new Vector2(x-640,360-y)*Mathf.Min(Screen.width/1280f,Screen.height/720f);
                var ms=new UnityEngine.InputSystem.LowLevel.MouseState{position=p,buttons=1};
                UnityEngine.InputSystem.InputSystem.QueueStateEvent(mouse,ms);
                yield return null;yield return new WaitForEndOfFrame();
                ms.buttons=0;UnityEngine.InputSystem.InputSystem.QueueStateEvent(mouse,ms);
                yield return null;yield return new WaitForEndOfFrame();
            }
            SelectForModule("S","S04");yield return null;
            yield return Tap(932,304);Must(pendingOperation==Operation.RightAbdominal,"click kidney");
            yield return Tap(949,480);Must(pendingOperation==Operation.RightLumbar,"click route");
            yield return Tap(936,598);Must(page==Page.Work&&Retro&&Code=="S04"&&Task.kind=="assembly","special training");
            yield return CheckPendantInputs();
            Begin("C","C03");yield return null;
            Must(!wireLensOpen,"wire lens starts folded");
            yield return Tap(1104,104);
            Must(wireLensOpen,"open wire lens");
            for(int v=1;v<=4;v++){
                yield return Tap(949f+(v%4)*86f,501f);
                Must(visionFocus==v%4&&index==0&&carrying<0&&!FloorWalking,"vision focus selection "+v);
            }
            yield return Tap(1104,104);
            Must(!wireLensOpen,"close wire lens");
            player.Place(WireStand,WireFocus);
            yield return null;yield return null;
            IEnumerator ClickCablePoint(Vector3 world,string name){
                var screen=player.eye.WorldToScreenPoint(world);
                float units=Mathf.Min(Screen.width/1280f,Screen.height/720f);
                float px=(screen.x-Screen.width*.5f)/units+640;
                float py=360-(screen.y-Screen.height*.5f)/units;
                Debug.Log("CABLE MOUSE "+name+" "+px+","+py);
                yield return Tap(px,py);
                float end=Time.realtimeSinceStartup+6;
                while((IsMoving||busy||travel)&&Time.realtimeSinceStartup<end)yield return null;
                yield return null;yield return null;
                Must(!IsMoving&&!busy&&!travel,"mouse action timeout "+name);
            }
            yield return Capture("wiring-ready");
            for(int k=0;k<5;k++){
                Must(!FeedReady&&index==k&&step==0,"wire sequence "+k);
                yield return ClickCablePoint(RestPoint(k),"take "+k);
                Must(carrying==k&&step==1,"mouse take wire "+k+" got "+carrying+" step "+step);
                if(k==0)yield return Capture("wiring-aim");
                yield return ClickCablePoint(JackPoint(k),"seat "+k);
                Must(carrying<0&&tower.mask==((2<<k)-1),"mouse seat wire "+k+" mask "+tower.mask);
                Must(FeedReady==(k==4),"mouse feed timing "+k);
            }
            yield return Capture("wiring-signal");
            yield return ClickCablePoint(MonitorFace,"verify");
            Must(page==Page.Summary,"mouse monitor");
            Debug.Log("CASE MOUSE PASS five cables, eleven screen clicks and monitor");
            Home();
        }finally{
            LabInput.replayMouse=null;UnityEngine.InputSystem.InputSystem.RemoveDevice(mouse);config.backgroundBehavior=background;
        }
#endif
        photoMode=true;
        yield return CheckVisionEquipment();
        SelectForModule("S","S04");ChoosePending(Operation.RightLumbar);ConfirmCase();
        index=1;Rebuild();
        foreach(int i in new[]{0,1,2})targets[i].use();
        Best.use();Must(taskArm()&&misses==1&&selections.Count==0&&deducted>0,"wrong group");
        bool taskArm()=>Task.kind=="armset";
        targets[1].use();targets[1].use();Must(selections.Count==0,"toggle");
        for(int k=0;k<4;k++)Best.use();
        Must(Task.kind=="dock"&&Task.arm==1&&points["S04"]==1.5f,"retry group");
        SelectForModule("S","S04");ChoosePending(Operation.Prostate);ConfirmCase();
        Must(!Renal&&tasks.All(t=>t.kind!="armset")&&points.Values.Sum()==0,"reset");
        foreach(var mode in new[]{Operation.Prostate,Operation.RightAbdominal,Operation.RightLumbar}){
            Begin("S","S04",mode);
            for(int j=0;j<9;j++)Best.use();
            Must(PortPhase&&PlacedPorts==0&&index==0,"early placement");
            targets.First(t=>!t.goal).use();Must(misses==1&&carrying==-1,"wrong tray");
            Best.use();var old=Best;Pause();Resume();old.use();
            Must(PlacedPorts==0&&carrying==0,"stale placement");
            targets.First(t=>!t.goal&&t!=returnPoint).use();
            Must(PlacedPorts==0&&carrying==0&&misses==2,"mismatched mark");
            returnPoint.use();Must(carrying==-1&&PlacedPorts==0,"return");
            int count=PortCount;
            for(int j=0;j<count;j++){
                Best.use();Must(carrying==j&&dwellSeconds.ContainsKey(Best),"pickup");
                var seat=Best;seat.use();seat.use();Must(PlacedPorts==j+1,"duplicate");
            }
            Must(index==1&&points["S04"]<4,"settlement");
            player.Place(V(-.18f,0,-1.985f),V(0,1.42f,-.61f));ui.Clear();
            yield return null;yield return Capture("placed-"+mode);
            for(int j=0;j<(Renal?4:0)+3*count;j++)Best.use();
            Must(Task.kind=="scope"&&PlacedPorts==count,"linking");
            player.Place(V(-.44f,0,-1.955f),V(0,1.475f,-.53f));ui.Clear();
            yield return null;yield return Capture("connected-"+mode);
        }
        Debug.Log("CASE PORT PASS three cases, empty, wrong tray, stale, mismatch, pause, return, double use, complete, docking");
        Home();yield return null;
        Debug.Log("CASE SELECT PASS mouse, module, toggle, wrong arm, penalty, retry, reset");
        int moves=0,rayMiss=0,noPath=0,uiCount=0;
        foreach(string run in new[]{"SA","SL","CA","SAE","SLE","CAE"}){
            string job=run.Substring(0,1);
            exam=run.EndsWith("E");identificationFirst=exam;
            var chosen=run[1]=='L'?Operation.RightLumbar:Operation.RightAbdominal;
            Begin(job);int guard=0;int n=0;
            bool captured=false;
            string last="";
            while((page==Page.Work||page==Page.Procedure)&&guard++<540){
                if(page==Page.Procedure){
                    Must(prep==7&&operation==Operation.Unassigned&&!caseShortcut,"selection timing");
                    ConfirmCase();Must(page==Page.Procedure,"empty choice");
                    if(job=="C"){ChoosePending(Operation.RightLumbar);Must(pendingOperation==Operation.Unassigned,"invalid route");}
                    ChoosePending(chosen);
                    if(!exam){yield return null;yield return Capture("choice-"+run);}
                    ConfirmCase();Must(page==Page.Work&&operation==chosen&&journal.procedure==CaseLabel&&Task==null,"case not recorded");
                    Must(tasks.Length==(job=="S"?39:25),"bank size");
                    if(job=="S"){
                        int offset=Retro?1:0;
                        Must(tasks.First(t=>t.kind=="armset").answer.SequenceEqual(Enumerable.Range(offset,3)),"arm numbers");
                        Must(tasks.First(t=>t.kind=="scope").answer[0]==offset+1,"scope assignment");
                        Must(tasks.Where(t=>t.kind=="mount").All(t=>t.arm==offset+(1-t.answer[0])*2),"instrument assignment");
                        Must(tasks.Count(t=>t.m=="S05")==4,"renal questions");
                    }else Must(tasks[0].opts[tasks[0].answer[0]]=="半侧卧位"&&tasks[1].items.Length==11&&tasks[1].items.Sum(i=>i.qty)==17,"pose, quantity");
                    yield return null;continue;
                }
                if(busy){phaseStart-=2;Animate();yield return null;continue;}
                var q=Task;
                if(exam&&IsStock&&carrying<0&&service!=Service.Check){
                    int row=Difference();if(row<0)PickMode(Service.Check);else PickRow(row);
                }
                if(guard%40==0)Debug.Log("CASE ROUTE "+run+" "+guard+" "+q?.id+" "+step+" "+Best?.name);
                if(Best!=null){
                    if(Task?.kind=="laser")TestPendantAlignment();
                    if(IsStock&&service==Service.Pick&&carrying<0&&amount==1&&need[selected]>1)ChangeBatch(need[selected]);
                    var t=Best;
                    Approach(false,true);
                    if(!travel){Debug.LogWarning("CASE PATH "+run+" "+q?.id+" "+t.name+" from "+player.position+" to "+t.pos);noPath++;Approach();}
                    else{int limit=0;while(travel&&limit++<150){pathTime+=.08f;Glide();}Must(!travel,"glide timeout");}
                    var hit=Intersect(new Ray(player.position,player.eye.transform.forward),out _);
                    if(hit!=t||!CanOperate(t)){
                        rayMiss++;Debug.LogWarning("CASE TARGET "+run+" "+q?.id+" "+t.name+" "+t.pos+" got "+hit?.name+" from "+player.position);
                    }
                    if(!exam&&q!=null){
                        string shot=null;
                        if(q.kind=="calibrate"||q.kind=="hold")shot="optics-"+q.kind;
                        if(q.kind=="wire"&&step>=2)shot="vision-"+q.id+"-"+step;
                        if(q.kind=="wire"&&step==0&&carrying<0&&q.id=="C03-01")shot="vision-start";
                        if(PortPhase&&carrying>=0)shot=run+"-port-"+PlacedPorts;
                        if(q.kind=="dock"&&part==1)shot=run+"-link-"+q.arm;
                        if(q.kind=="armset"&&selections.Count==3||q.kind=="mount"&&carrying>=0||q.kind=="scope"&&carrying>=0)shot=run+"-"+q.id;
                        if(job=="C"){
                            if(q.kind=="park"&&!WiredRoom)throw new Exception("Cable board was lost");
                            if(q.kind=="cart"&&!AtBed&&cartCount==0&&carrying<0)shot="supplies";
                            if(AtBed&&receiptRow==0&&!captured){captured=true;shot="handoff";}
                            if(q.kind=="position"&&(q.target==2||q.target==6||q.target==8||q.target==10)&&step==0&&carrying<0)shot="posture-"+q.target;
                            if(q.kind=="park"&&step==1||q.kind=="laser"||q.kind=="ports"&&step==1)shot="device-"+q.kind;
                        }
                        if(shot!=null&&shot!=last){
                            if(focusRing&&Hint!=null)ui.SetTextPos(focusRing.rectTransform,t.pos+Vector3.up*.06f);
                            if(hover)hover.text=t.name+"    "+Dist(player.position,t.pos).ToString("0.0")+" 米";
                            last=shot;alertEnd=0;for(int i=0;i<6;i++)yield return null;
                            yield return Capture(shot);
                        }
                    }
                    StartAction(t);Must(IsMoving,"unreachable "+q?.id+" "+t.name);
                    int tick=0;while(IsMoving&&tick++<20)AdvanceAction(.115f);
                    Must(!IsMoving,"motion "+q?.id);moves++;n++;
                }else if(q!=null){
                    if(!exam&&(q.kind=="pose"||q.kind=="region"||q.kind=="single"||q.kind=="side")){
                        yield return null;yield return Capture(run+"-"+q.id);
                    }
                    foreach(int k in q.answer)ui.TestChoice(k);
                    if(q.kind=="pose"||q.kind=="multi")ui.TestChoice(q.opts.Length);
                    uiCount++;
                }else throw new Exception("No destination "+run+" "+prep);
                if(guard%5==0)yield return null;
            }
            Must(page==Page.Summary&&Mathf.Abs(MaxPoints()-100)<.01f&&Mathf.Abs(points.Values.Sum()-100)<.01f&&misses==0,"incomplete "+run+" "+Task?.id+" "+step+" score="+points.Values.Sum()+" errors="+misses);
            var receipts=journal.entries.Where(x=>x.description.StartsWith("接收盘签收 ")).ToArray();
            Must(job=="S"?bagTransferred&&journal.entries.Count(x=>x.description.StartsWith("领用 "))==6:receipts.Length==17&&receipts.Select(t=>t.description).Distinct().Count()==17,"handoff "+run);
            Must(journal.title.Contains(CaseLabel),"result label");
            Debug.Log("CASE COMPLETE "+run+" tasks="+tasks.Length+" actions="+n+" points="+points.Values.Sum()+" errors="+misses+" receipts="+receipts.Length);
            if(!exam){yield return Capture("result-"+run);Review(journal,0,false);yield return Capture("review-"+run);}
            Home();yield return null;
        }
        Debug.Log("CASE CHECK "+(rayMiss==0&&noPath==0?"PASS":"FAIL")+" runs=6 actions="+moves+" dialogs="+uiCount+" missedRays="+rayMiss+" noPath="+noPath);
        Application.Quit(rayMiss==0&&noPath==0?0:3);
    }
}
