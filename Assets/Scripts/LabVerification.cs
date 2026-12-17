using System;
using System.Collections;
using System.IO;
using System.Linq;
using UnityEngine;

public sealed partial class NursingLab {
    string CaptureDir=>Path.Combine(Path.GetDirectoryName(Application.dataPath),"LabChecks");
    IEnumerator Capture(string n){
        yield return new WaitForEndOfFrame();
        var target=RenderTexture.GetTemporary(Screen.width,Screen.height,24,RenderTextureFormat.ARGB32,RenderTextureReadWrite.Default,(Viewer.Arg("-scene11")||Viewer.Arg("-plates9")||Viewer.Arg("-trisection")||Viewer.Arg("-socketcheck"))?4:1);
        var oldTarget=RenderTexture.active;
        var oldCamera=player.eye.targetTexture;
        Canvas.ForceUpdateCanvases();
        player.eye.targetTexture=target;
        player.eye.Render();RenderTexture.active=target;
        var t=new Texture2D(Screen.width,Screen.height,TextureFormat.RGB24,false);
        t.ReadPixels(new Rect(0,0,Screen.width,Screen.height),0,0);t.Apply();
        File.WriteAllBytes(Path.Combine(CaptureDir,n+".png"),t.EncodeToPNG());Destroy(t);
        player.eye.targetTexture=oldCamera;RenderTexture.active=oldTarget;RenderTexture.ReleaseTemporary(target);
    }
    IEnumerator CheckDevices(){
#if !UNITY_ANDROID
        var behavior=UnityEngine.InputSystem.InputSystem.settings.backgroundBehavior;
        UnityEngine.InputSystem.InputSystem.settings.backgroundBehavior=UnityEngine.InputSystem.InputSettings.BackgroundBehavior.IgnoreFocus;
        var keyboard=UnityEngine.InputSystem.InputSystem.AddDevice<UnityEngine.InputSystem.Keyboard>();
        var mouse=UnityEngine.InputSystem.InputSystem.AddDevice<UnityEngine.InputSystem.Mouse>();
        LabInput.replayMouse=mouse;LabInput.replayKeys=keyboard;
        try{
            Home();exam=false;
            yield return null;yield return new WaitForEndOfFrame();
            Vector2 At(float x,float y)=>new Vector2(Screen.width/2f,Screen.height/2f)+new Vector2(x-640,360-y)*Mathf.Min(Screen.width/1280f,Screen.height/720f);
            var position=At(361,420);
            var ms=new UnityEngine.InputSystem.LowLevel.MouseState{position=position,buttons=1};
            UnityEngine.InputSystem.InputSystem.QueueStateEvent(mouse,ms);
            yield return null;yield return new WaitForEndOfFrame();
            if(page!=Page.Home||preferred!="C")throw new Exception("Role tile");
            ms.buttons=0;UnityEngine.InputSystem.InputSystem.QueueStateEvent(mouse,ms);
            yield return null;yield return new WaitForEndOfFrame();
            ms.position=At(243,557);ms.buttons=1;UnityEngine.InputSystem.InputSystem.QueueStateEvent(mouse,ms);
            yield return null;yield return new WaitForEndOfFrame();
            if(page!=Page.Work||role!="C")throw new Exception("Mouse role selection "+page+" "+role+" focus="+Application.isFocused+" xy="+ui.pointer+" ms="+mouse.position.ReadValue()+" down="+player.down+" button="+mouse.leftButton.isPressed+" enabled="+mouse.enabled);
            ms.buttons=0;UnityEngine.InputSystem.InputSystem.QueueStateEvent(mouse,ms);
            yield return null;preferred="S";Home();
            var ks=new UnityEngine.InputSystem.LowLevel.KeyboardState(UnityEngine.InputSystem.Key.Digit1);
            UnityEngine.InputSystem.InputSystem.QueueStateEvent(keyboard,ks);yield return null;yield return new WaitForEndOfFrame();
            if(page!=Page.Work||role!="S")throw new Exception("Keyboard role selection");
            yield return Capture("entrance");
            yield return Tap(1196,41);
            if(page!=Page.Pause)throw new Exception("Pause");
            yield return Capture("paused");yield return Tap(632,489);
            if(!leaving)throw new Exception("Confirm abandon");
            yield return Capture("confirm");yield return Tap(520,427);
            if(page!=Page.Work||prep!=0)throw new Exception("Resume training");
            var start=player.position;
            ks=new UnityEngine.InputSystem.LowLevel.KeyboardState(UnityEngine.InputSystem.Key.W);
            UnityEngine.InputSystem.InputSystem.QueueStateEvent(keyboard,ks);
            for(int i=0;i<10;i++)yield return null;
            if(Dist(start,player.position)<.001f)throw new Exception("No movement with W");
            Begin("S","S01");PickRow(13);Approach();
            ks=new UnityEngine.InputSystem.LowLevel.KeyboardState();
            UnityEngine.InputSystem.InputSystem.QueueStateEvent(keyboard,ks);
            IEnumerator Tap(float x,float y){
                ms.position=At(x,y);ms.buttons=1;UnityEngine.InputSystem.InputSystem.QueueStateEvent(mouse,ms);
                yield return null;yield return new WaitForEndOfFrame();
                ms.buttons=0;UnityEngine.InputSystem.InputSystem.QueueStateEvent(mouse,ms);
                yield return null;yield return new WaitForEndOfFrame();
            }
            yield return Tap(972,560);
            if(amount!=4||FloorWalking||carrying>=0)throw new Exception("Batch fill touches the world");
            yield return Tap(1091,512);
            if(amount!=3)throw new Exception("Minus adjustment");
            yield return Tap(1227,110);
            if(!compactStock||FloorWalking)throw new Exception("Close list");
            yield return Capture("compact");
            yield return Tap(1137,101);
            if(compactStock||FloorWalking||amount!=3)throw new Exception("Expand list");
            yield return Tap(1141,562);
            if(page!=Page.Detail)throw new Exception("Inspect batch");
            yield return Tap(803,636);
            if(zoom<=1)throw new Exception("Zoom");
            yield return Tap(927,636);
            if(zoom!=1)throw new Exception("Reset view");
            yield return Tap(1134,65);
            if(page!=Page.Work||amount!=3)throw new Exception("Resume stock");
            yield return Tap(1167,456);
            if(selected!=15)throw new Exception("Next page");
            yield return Tap(988,456);
            if(selected!=10)throw new Exception("Previous page");
            yield return Tap(1082,366);
            if(selected!=13||FloorWalking)throw new Exception("Select row");
            Debug.Log("LAB UI PASS role, launch, fill, minus, fold, expand, observation, zoom, reset, return, pages, select");
            Approach();
            ks=new UnityEngine.InputSystem.LowLevel.KeyboardState(UnityEngine.InputSystem.Key.Digit4);
            UnityEngine.InputSystem.InputSystem.QueueStateEvent(keyboard,ks);yield return null;yield return new WaitForEndOfFrame();
            if(amount!=4)throw new Exception("Numeric batch key");
            ks=new UnityEngine.InputSystem.LowLevel.KeyboardState(UnityEngine.InputSystem.Key.E);
            UnityEngine.InputSystem.InputSystem.QueueStateEvent(keyboard,ks);yield return null;yield return new WaitForEndOfFrame();
            if(!IsMoving)throw new Exception("E failed to pick batch");
            while(IsMoving)yield return null;
            if(ledger.InHand!=4||cartCount!=0)throw new Exception("Unexpected hand contents");
            Approach();
            for(int n=0;n<33;n++)yield return null;
            if(scanned||ledger.InHand!=4)throw new Exception("Holding pickup must not activate reader");
            UnityEngine.InputSystem.InputSystem.QueueStateEvent(keyboard,new UnityEngine.InputSystem.LowLevel.KeyboardState());
            yield return null;yield return new WaitForEndOfFrame();
            UnityEngine.InputSystem.InputSystem.QueueStateEvent(keyboard,ks);
            int guard=0;
            while((!scanned||IsMoving)&&guard++<320)yield return null;
            if(!scanned||cartCount!=0)throw new Exception("Held E reader or repeat "+scanned+" "+holdTime+" "+requireRelease+" "+hover.text);
            UnityEngine.InputSystem.InputSystem.QueueStateEvent(keyboard,new UnityEngine.InputSystem.LowLevel.KeyboardState());
            yield return null;yield return new WaitForEndOfFrame();
            Approach();UnityEngine.InputSystem.InputSystem.QueueStateEvent(keyboard,ks);
            yield return null;yield return new WaitForEndOfFrame();while(IsMoving)yield return null;
            if(cartCount!=4||ledger.InHand!=0)throw new Exception("E failed to place batch");
            UnityEngine.InputSystem.InputSystem.QueueStateEvent(keyboard,new UnityEngine.InputSystem.LowLevel.KeyboardState());
            yield return null;yield return new WaitForEndOfFrame();
            yield return CheckGuide(mouse,keyboard);
            Begin("S","S04");Approach();yield return null;yield return Capture("work-aid");
            for(int stage=0;stage<3;stage++){
                if(!closeRoot||!Best.goal)throw new Exception("Detail panel unavailable");
                Approach();yield return null;yield return new WaitForEndOfFrame();
                Vector3 mark=closeCamera.WorldToViewportPoint(Best.pos);
                Vector2 pos=At(Monitor.x+mark.x*Monitor.width,Monitor.y+(1-mark.y)*Monitor.height);
                if(stage==2){
                    yield return Tap(Monitor.x+mark.x*Monitor.width,Monitor.y+(1-mark.y)*Monitor.height);
                    if(part!=1||step!=0||IsMoving)throw new Exception("Brief press accepted");
                    for(int n=0;n<6;n++)yield return null;
                }
                var click=new UnityEngine.InputSystem.LowLevel.MouseState{position=pos,buttons=1};
                UnityEngine.InputSystem.InputSystem.QueueStateEvent(mouse,click);
                yield return null;yield return new WaitForEndOfFrame();
                for(int wait=0;stage==2&&wait<300&&!IsMoving;wait++)yield return null;
                if(!IsMoving)throw new Exception("Lens mouse target "+stage+" "+ui.pointer+" "+pos+" "+hover.text+" "+feedback.text);
                click.buttons=0;UnityEngine.InputSystem.InputSystem.QueueStateEvent(mouse,click);
                while(IsMoving)yield return null;
                if(misses>0||stage==0&&carrying!=0||stage==1&&part!=1||stage==2&&step!=1)throw new Exception("Lens mouse result "+stage);
                yield return null;
            }
            Approach();Best.use();yield return null;
            if(carrying!=1)throw new Exception("Followup component");
            foreach(var key in new[]{UnityEngine.InputSystem.Key.X,UnityEngine.InputSystem.Key.V,UnityEngine.InputSystem.Key.V}){
                UnityEngine.InputSystem.InputSystem.QueueStateEvent(keyboard,new UnityEngine.InputSystem.LowLevel.KeyboardState(key));
                yield return null;yield return new WaitForEndOfFrame();
                UnityEngine.InputSystem.InputSystem.QueueStateEvent(keyboard,new UnityEngine.InputSystem.LowLevel.KeyboardState());
                yield return null;yield return new WaitForEndOfFrame();
                if(!recalling||carrying!=1||step!=1||!foldedLens&&macroSpot!=returnPoint)throw new Exception("Lens return state "+key);
            }
            returnPoint.use();
            if(carrying>=0||recalling||step!=1||part!=0)throw new Exception("Tray return altered progress");
            Debug.Log("LAB LENS PASS mouse pick, align, release interrupt, latch, X return, V toggle");
            Debug.Log("LAB DEVICES PASS mouse, role shortcuts, walk, four units, E pick, hold scanner, E tray");
        }finally{
            LabInput.replayMouse=null;LabInput.replayKeys=null;
            UnityEngine.InputSystem.InputSystem.RemoveDevice(mouse);
            UnityEngine.InputSystem.InputSystem.RemoveDevice(keyboard);
            UnityEngine.InputSystem.InputSystem.settings.backgroundBehavior=behavior;
        }
        Home();
#else
        yield break;
#endif
    }
    IEnumerator CheckSession(){
        Directory.CreateDirectory(CaptureDir);
        yield return CheckDevices();yield return null;yield return Capture("home");Help();yield return Capture("help");Select();yield return Capture("modules");
        Begin("S","S01");PickRow(13);ChangeBatch(3);Approach();yield return null;
        void Assert(bool valid,string where){if(!valid)throw new InvalidOperationException("LAB assessment "+where);}
        void Use(){Approach();Best.use();}
        yield return Capture("batch-3");
        var elsewhere=targets.First(t=>!t.goal);elsewhere.use();
        Assert(carrying<0&&cartCount==0&&selected==13,"wrong sku accepted");
        var first=Best;Use();first.use();
        Assert(cartCount==0&&carrying==13&&ledger.InHand==3&&ledger.Count(13,StockLedger.Place.Shelf)==17,"premature transfer");
        InspectStock();yield return null;yield return Capture("inspect");ExitDetail();
        Settle(13);Assert(cartCount==0&&!scanned,"without scan");
        Pause();Resume();Use();Assert(cartCount==0&&scanned,"reading hand label");
        Approach();yield return null;yield return Capture("ready-to-place");
        targets.First(t=>t.name.StartsWith("A 区")).use();
        Assert(cartCount==0&&ledger.InHand==3,"wrong bay");
        Approach();yield return null;yield return Capture("scanned");
        Use();Assert(cartCount==3&&packed[13]==3,"add");
        PickRow(13);PickMode(Service.Return);ChangeBatch(2);Use();
        Assert(cartCount==1&&ledger.InHand==2,"cart removal");
        targets.First(t=>t.name.StartsWith("M013")).use();
        Assert(carrying==13&&ledger.InHand==2&&ledger.Count(13,StockLedger.Place.Shelf)==17,"wrong return");
        Use();Assert(cartCount==1&&packed[13]==1&&ledger.Count(13,StockLedger.Place.Shelf)==19,"return");
        PickRow(13);ChangeBatch(3);Use();Use();Use();
        Assert(cartCount==4&&packed[13]==4,"replenishment");
        PickRow(13);ChangeBatch(22);Assert(amount==16,"cap");Use();CancelBatch();
        Assert(ledger.InHand==16&&cartCount==4,"remote cancellation");Use();
        Assert(ledger.InHand==0&&cartCount==4&&Capacity==16,"cancel at source");
        PickMode(Service.Check);Use();Assert(IsStock&&selected==0,"incomplete training");
        PickRow(11);InspectStock();yield return null;yield return Capture("syringe");ExitDetail();
        foreach(var row in Task.items)Assert(assets.Piece(row.id,stations)!=null,row.id);
        Review(journal,0,true);yield return Capture("exceptions");
        Home();exam=false;Begin("S","S01");
        Assert(Task.items.Length==40,"expanded inventory");
        for(int row=30;row<40;row++){
            PickMode(Service.Pick);PickRow(row);ChangeBatch(2);
            Approach(false,true);Assert(travel,"supplement shelf path "+row);
            while(travel){pathTime+=.12f;Glide();}
            var ray=new Ray(player.position,player.eye.transform.forward);
            Assert(Intersect(ray,out _)==Best&&CanOperate(Best),"supplement pick "+row);
            if(row==30){yield return null;yield return Capture("secondary");}
            Use();Use();Use();Assert(packed[row]==2,"supplement deposit "+row);
            PickMode(Service.Return);ChangeBatch(2);Use();Use();
            Assert(ledger.InHand==0&&packed[row]==0&&ledger.Count(row,StockLedger.Place.Shelf)==20,"supplement return "+row);
            yield return null;
        }
        Debug.Log("LAB SUPPLEMENT PASS 10 shelf rays, pick, scan, place, return");
        Home();Begin("S","S02");
        for(int id=1;id<=15;id++){
            ShowInstrument(id,false,true);yield return null;Assert(inspection&&specimen,"instrument "+id);
            if(id==15||id==9||id==1)yield return Capture("reference-"+id);ExitDetail();
        }
        Debug.Log("LAB ATLAS PASS 15 instruments");
        Home();exam=true;Begin("S");prep=8;Rebuild();Use();
        Assert(IsStock,"first exam task");PickMode(Service.Check);Assert(service==Service.Pick,"empty");
        Use();Use();Use();PickMode(Service.Check);Use();
        var seal=Best;var savedLedger=ledger;
        Use();seal.use();
        Assert(savedLedger.Locked&&!savedLedger.Pick(0,1,true)&&points["S01"]==1&&errors["S01"]==19,"sealed partial score");
        Debug.Log("LAB STOCK PASS wrong-sku, replay, hand, read-label, zone, physical-return, stock-cap, undo, incomplete, empty, partial score, sealed");
        Home();exam=false;yield return null;
        bool animateChecks=Viewer.Arg("-actions");
        int moves=0,missedRays=0,strokes=0,travels=0;
        foreach(var run in new[]{"S","C","SE","CE"}){
            string job=run.Substring(0,1);exam=run.Length>1;identificationFirst=exam;
            Begin(job);
            if(job=="S"){yield return null;yield return Capture("entry");}
            int guard=0;
            while((page==Page.Work||page==Page.Procedure)&&guard++<580){
                if(page==Page.Procedure){ChoosePending(Operation.Prostate);ConfirmCase();yield return null;continue;}
                if(busy){phaseStart-=2;Animate();yield return null;continue;}
                var q=Task;
                if(exam&&IsStock&&carrying<0&&service!=Service.Check){
                    int row=Difference();if(row<0)PickMode(Service.Check);else PickRow(row);
                }
                if(!exam&&AtDoor&&carrying>=0)yield return Capture("handover");
                if(!exam&&AtBed&&receiptRow==0)yield return Capture("bedside-"+carrying);
                if(guard%40==0)Debug.Log("LAB ROUTE "+run+" "+guard+" "+q?.id+" "+step+" "+Best?.name);
                if(Best!=null){
                    if(Task?.kind=="laser")TestPendantAlignment();
                    if(IsStock&&service==Service.Pick&&carrying<0&&amount==1&&need[selected]>1)ChangeBatch(need[selected]);
                    var t=Best;
                    if(animateChecks){
                        Approach(false,true);
                        if(!travel){Debug.LogWarning("LAB PATH failed "+job+" "+prep+" "+q?.id+" "+t.name+" at "+player.position);missedRays++;Approach();}
                        else{
                            while(travel){pathTime+=.08f;Glide();}
                            travels++;
                        }
                    }else Approach();
                    var ray=new Ray(player.position,player.eye.transform.forward);
                    var picked=Intersect(ray,out _);
                    if(picked!=t||Dist(player.position,t.pos)>t.range){
                        missedRays++;Debug.LogWarning("LAB TARGET "+job+" "+prep+" "+q?.id+" "+t.name+" "+Dist(player.position,t.pos)+" "+player.position);
                    }
                    moves++;
                    if(!exam&&macroSpotActive&&macroSpot!=null){
                        var point=closeCamera.WorldToViewportPoint(t.pos);
                        Ray detail=closeCamera.ViewportPointToRay(point);
                        if(Intersect(detail,out _)!=t||point.x<0||point.x>1||point.y<0||point.y>1)
                            Debug.LogError("LENS MISS "+q.id+" "+t.name+" "+point);
                        if((q.id=="S04-01"||q.id=="S04-02"||q.id=="S04-06"||q.id=="S04-07"||q.id=="S04-09"||q.id=="S04-10"||q.id=="S03-02"||q.id=="C03-01"||q.id=="C03-04"||q.id=="S05-01"||q.id=="C02-01")){
                            yield return null;yield return Capture("lens-"+q.id+"-"+moves);
                        }
                    }
                    if(!exam&&PortPhase&&carrying>=0){yield return null;yield return Capture("prostate-port-"+PlacedPorts);}
                    if(job=="S"&&prep==2||job=="S"&&prep==1||job=="S"&&prep==4||q?.id=="S01-01"&&carrying<0&&cartCount==0||
                       q?.id=="S04-02"&&carrying>=0||q?.id=="C03-01"&&carrying==0||q?.kind=="laser"||q?.kind=="park"&&step==0)
                     {yield return null;yield return Capture(q==null?"step"+prep+(prep==2&&placedPair?"placed":""):q.id);}
                    if(q?.id=="C03-04"&&carrying<0){yield return null;yield return Capture("wires");}
                    if(animateChecks){
                        var name=q?.id??"prep"+prep;
                        bool save=(job=="S"&&(prep==0||prep==1||prep==3||prep==4||prep==6||q?.id=="S01-01"&&cartCount==0||q?.id=="S04-02")||
                            job=="C"&&(name=="C03-01"||name=="C02-01"||name=="C04-03"));
                        bool has=carried;
                        StartAction(picked==t?picked:t);
                        if(!IsMoving)throw new Exception("Missed "+name);
                        AdvanceAction(actionTime*.37f);
                        if(save){yield return null;yield return Capture("reach-"+name+(has?"-deposit":"-pick"));}
                        int limit=0;
                        while(IsMoving&&limit++<12)AdvanceAction(.136f);
                        if(IsMoving)throw new Exception("Motion did not finish "+name);
                        strokes++;
                        if(save&&!has&&page==Page.Work){
                            for(int j=0;j<11;j++)yield return null;
                            yield return Capture("after-"+name);
                        }
                    }else (picked==t?picked:t).use();
                }else if(q!=null){
                    if(q.id=="S02-01"||q.id=="C01-01"||q.id=="S05-02")yield return Capture(q.id);
                    if(q.kind=="identify"&&step==1){InspectTip(int.Parse(q.model.Substring(1)));yield return null;if(q.id=="S02-01")yield return Capture("tip");ExitDetail();}
                    foreach(int k in q.answer)ui.TestChoice(k);
                    if(q.kind=="pose"||q.kind=="multi")ui.TestChoice(q.opts.Length);
                }else throw new InvalidOperationException("No destination");
                if(moves%5==0)yield return null;
            }
            yield return Capture(run+"-score");
            if(page!=Page.Summary||Mathf.Abs(MaxPoints()-100)>.01f||Mathf.Abs(points.Values.Sum()-100)>.01f||misses!=0)
                throw new Exception("Route incomplete "+run+" "+Task?.id+" step="+step+" misses="+misses+" score="+points.Values.Sum());
            Assert(job=="S"?bagTransferred&&journal.entries.Count(x=>x.description.StartsWith("领用 "))==6:journal.entries.Count(x=>x.description.StartsWith("接收盘签收 "))==6,"missing handoff "+run);
            Debug.Log("LAB COMPLETE "+run+" "+journal.entries.Count+" events");
            Review(journal,0,false);yield return Capture(run+"-review");
            Home();yield return null;
        }
        exam=identificationFirst=false;
        foreach(var m in assets.course.modules){
            Begin(m.id.Substring(0,1),m.id);
            if(Task.m!=m.id)throw new Exception("Wrong module");
            Pause();Resume();Home();yield return null;
        }
        Begin("S");NextPrep();NextPrep();NextPrep();NextPrep();
        targets.Find(t=>!t.goal).use();
        if(prep!=4||misses!=1)throw new Exception("Uniform guard");
        Begin("C","C03");targets.Find(t=>!t.goal).use();
        if(misses!=1||deducted<=0||carrying>=0)throw new Exception("Mismatch should be recoverable");
        for(int j=0;j<2;j++)Best.use();
        if(points["C03"]!=3)throw new Exception("Retry did not carry penalty");
        Home();
        CheckHandlingErrors();
        Begin("C","C01");index=1;Rebuild();
        Use();Use();Use();PickRow(1);ChangeBatch(2);Use();Use();Use();
        PickRow(2);Use();Use();Use();PickRow(3);ChangeBatch(2);Use();Use();Use();
        var read=Best;Use();read.use();Assert(!AtBed&&reviewing,"double reader activation");
        Use();Assert(AtBed&&ledger.Locked,"bedside activation");
        var bad=targets.First(t=>!t.goal);bad.use();Assert(receiptRow==0&&carrying<0,"wrong bedside pick");
        Use();targets.First(t=>t.name=="接收盘 P02").use();
        Assert(carrying==0&&receiptRow==0,"misdelivery");returnPoint.use();Assert(carrying<0&&receiptRow==0,"receipt cancel");
        Use();Pause();Resume();Use();Assert(receiptRow==1&&receiptOffset==0,"resumed receipt");
        Debug.Log("LAB DISPATCH PASS sealed, stale, wrong pick, wrong receipt, source return, resume");
        Home();
        if(animateChecks)Debug.Log("LAB ANIMATIONS "+strokes+" assistedMoves="+travels+" light="+HighDetail);
        Debug.Log("LAB CHECK "+(missedRays==0?"PASS":"FAIL")+" routes=4 modules=9 interactions="+moves+" missedRays="+missedRays+" retryTests=2");
        Application.Quit(missedRays==0?0:3);
    }
}

