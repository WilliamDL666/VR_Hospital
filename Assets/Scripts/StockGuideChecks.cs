using System;
using System.Collections;
using System.IO;
using UnityEngine;
#if !UNITY_ANDROID
using UnityEngine.InputSystem;
using UnityEngine.InputSystem.LowLevel;
#endif

// Guided S01 preparation, driven through queued mouse and keyboard events.
// Runs inside -labtest, or alone with -guidetest (add -screen-width / -screen-height for layout shots).
public sealed partial class NursingLab {
#if !UNITY_ANDROID
    IEnumerator CheckGuide(Mouse mouse,Keyboard kb){
        const float MainX=896,MainY=649;
        var shelfPlace=StockLedger.Place.Shelf;
        void Must(bool ok,string what){
            if(!ok)throw new InvalidOperationException("GUIDE FAIL "+what+"  row="+selected+" batch="+amount+" hand="+carrying+
                " cart="+cartCount+" service="+service+" phase="+pilot.phase+" walking="+FloorWalking+" page="+page+" at="+player.position+" note="+message);
        }
        Vector2 At(float x,float y)=>new Vector2(Screen.width/2f,Screen.height/2f)+new Vector2(x-640,360-y)*Mathf.Min(Screen.width/1280f,Screen.height/720f);
        IEnumerator Frames(int n){for(int i=0;i<n;i++)yield return null;}
        IEnumerator Tap(float x,float y){
            var ms=new MouseState{position=At(x,y),buttons=1};
            InputSystem.QueueStateEvent(mouse,ms);
            yield return null;yield return new WaitForEndOfFrame();
            ms.buttons=0;InputSystem.QueueStateEvent(mouse,ms);
            yield return null;yield return new WaitForEndOfFrame();
        }
        IEnumerator Press(Key key){
            InputSystem.QueueStateEvent(kb,new KeyboardState(key));
            yield return null;yield return new WaitForEndOfFrame();
            InputSystem.QueueStateEvent(kb,new KeyboardState());
            yield return null;yield return new WaitForEndOfFrame();
        }
        IEnumerator Until(Func<bool> done,string what,float seconds=25){
            float end=Time.realtimeSinceStartup+seconds;
            while(!done()&&Time.realtimeSinceStartup<end)yield return null;
            Must(done(),what+" timed out");
        }
        bool Rested()=>!pilot.Active&&!pilot.request&&!IsMoving&&!FloorWalking&&!travel&&Time.unscaledTime>=pilot.restUntil;
        IEnumerator Shot(string name){
            alertEnd=0;yield return Frames(8);
            yield return Capture("guide-"+name+"-"+Screen.height);
        }
        void Use(){Approach();Best.use();}
        InputSystem.QueueStateEvent(mouse,new MouseState{position=At(640,300)});
        InputSystem.QueueStateEvent(kb,new KeyboardState());

        // 1. First entry, default selection, and M009 at 1 of 2.
        Home();exam=false;Begin("S","S01");yield return null;yield return new WaitForEndOfFrame();
        Must(Guided&&ShowRail&&selected==0&&amount==1&&pilot.face,"entry shows the deck on the first unmet item");
        yield return Shot("1-entry");
        PickRow(8,true);
        Must(amount==2&&need[8]==2,"empty cart suggests the full requirement");
        ChangeBatch(1);Use();Use();Use();
        Must(packed[8]==1&&selected==8&&amount==1&&service==Service.Pick&&ShowRail,"M009 at 1/2 suggests one more");
        yield return Shot("2-select");
        int shelf=ledger.Count(8,shelfPlace);
        yield return Tap(MainX,MainY);
        Must(pilot.Active&&pilot.kind==GuideKind.Fetch,"mouse click starts the fetch");
        Must(cartCount==1&&carrying<0,"a remote click moves nothing by itself");
        yield return Until(()=>carrying==8&&Rested(),"fetch M009");
        Must(ledger.InHand==1&&cartCount==1&&packed[8]==1&&ledger.Count(8,shelfPlace)==shelf-1,"fetch moved exactly one serial");
        Must(Dist(player.position,Bin(8))<=2.02f,"picked beside the real shelf");
        yield return Shot("3-holding");
        yield return Press(Key.Space);
        Must(pilot.Active&&pilot.kind==GuideKind.Place,"space starts the delivery");
        bool leaked=false;
        yield return Until(()=>{
            if(carrying>=0&&!scanned&&cartCount!=1)leaked=true;
            return carrying<0&&Rested();
        },"deliver M009");
        Must(!leaked,"cart stayed at 1 until the label was read");
        Must(packed[8]==2&&cartCount==2&&ledger.InHand==0&&ledger.Count(8,shelfPlace)==shelf-1,"M009 is exactly 2/2 after two operations");
        Must(selected==0&&service==Service.Pick&&amount==1,"next unmet item is selected");
        yield return Frames(40);
        Must(carrying<0&&Rested()&&cartCount==2,"the list is never completed automatically");
        yield return Shot("4-placed");

        // 2. Double click and key repeat take one batch.
        yield return Tap(MainX,MainY);yield return Tap(MainX,MainY);yield return Press(Key.Space);
        yield return Until(()=>carrying==0&&Rested(),"double click fetch");
        Must(ledger.InHand==1&&ledger.Count(0,shelfPlace)==Limit-1&&cartCount==2,"double click took a single batch");

        // 3. WASD takes over on the way; the old command never lands.
        yield return Press(Key.Space);
        yield return Until(()=>FloorWalking,"delivery walk");
        yield return Frames(6);
        InputSystem.QueueStateEvent(kb,new KeyboardState(Key.S));
        yield return Frames(3);
        Must(!GuideBusy&&!FloorWalking,"keyboard takes over");
        InputSystem.QueueStateEvent(kb,new KeyboardState());
        yield return Frames(50);
        Must(carrying==0&&!scanned&&cartCount==2&&ledger.InHand==1,"no stale delivery after takeover");

        // 4. Pausing while the label is read never loads the cart.
        yield return Press(Key.Space);
        yield return Until(()=>pilot.phase==GuidePhase.Dwell&&pilot.hold>0,"reader dwell");
        yield return Press(Key.Escape);
        Must(page==Page.Pause&&!scanned&&cartCount==2,"paused during the scan");
        yield return Frames(20);
        yield return Press(Key.Escape);
        Must(page==Page.Work,"resumed");
        yield return Frames(50);
        Must(!GuideBusy&&!scanned&&carrying==0&&cartCount==2&&ledger.InHand==1,"paused scan left the batch in hand");

        // 5. Holding: put it back, X still toggles the manual return, then deliver.
        yield return Tap(1090,679);
        Must(undoPending&&GuideBusy,"put back request");
        yield return Until(()=>carrying<0&&Rested(),"put back");
        Must(ledger.Count(0,shelfPlace)==Limit&&ledger.InHand==0&&cartCount==2&&packed[0]==0&&selected==0,"batch is back on its shelf");
        yield return Press(Key.Space);
        yield return Until(()=>carrying==0&&Rested(),"fetch again");
        yield return Press(Key.X);Must(undoPending&&!GuideBusy&&carrying==0,"X asks for a manual return");
        yield return Press(Key.X);Must(!undoPending&&carrying==0,"X again continues");
        yield return Press(Key.Space);
        yield return Until(()=>carrying<0&&Rested(),"deliver M001");
        Must(packed[0]==1&&cartCount==3&&ledger.InHand==0,"M001 loaded once");

        // 6. Several of a kind, number keys, the stock cap, and unconfirmed rows.
        PickRow(13,true);Must(amount==4&&need[13]==4,"multi quantity default");
        yield return Press(Key.Digit9);Must(amount==9,"number key overrides the batch");
        ChangeBatch(Limit+5);Must(amount==Limit,"stock cap");
        yield return Press(Key.Digit4);Must(amount==4,"number key back to four");
        PickRow(2,true);Must(need[2]==0&&amount==1&&Difference()!=2,"unconfirmed row is never auto filled");
        PickRow(13,true);
        yield return Press(Key.Space);
        yield return Until(()=>carrying==13&&Rested(),"fetch four");
        Must(ledger.InHand==4&&ledger.Count(13,shelfPlace)==Limit-4,"four in one trip");
        yield return Press(Key.Space);
        yield return Until(()=>carrying<0&&Rested(),"deliver four");
        Must(packed[13]==4&&cartCount==7,"four loaded");

        // 7. Too many: the deck turns to returning the surplus.
        PickRow(9,true);Must(amount==2,"M010 default");
        ChangeBatch(3);
        yield return Press(Key.Space);yield return Until(()=>carrying==9&&Rested(),"fetch three");
        yield return Press(Key.Space);yield return Until(()=>carrying<0&&Rested(),"deliver three");
        Must(packed[9]==3&&service==Service.Return&&selected==9&&amount==1&&ShowRail,"surplus of one offered for return");
        yield return Press(Key.Space);yield return Until(()=>carrying==9&&Rested(),"take surplus from cart");
        Must(ledger.InHand==1&&packed[9]==2,"one back in hand");
        yield return Press(Key.Space);yield return Until(()=>carrying<0&&Rested(),"surplus to shelf");
        Must(packed[9]==2&&ledger.Count(9,shelfPlace)==Limit-2&&service==Service.Pick&&cartCount==9,"surplus returned");

        // 8. Early check finds the gap and does not seal.
        yield return Press(Key.T);
        Must(service==Service.Check&&ShowRail,"T opens the check on the deck");
        yield return Press(Key.Space);
        yield return Until(()=>service!=Service.Check&&Rested(),"early count");
        Must(service==Service.Pick&&!ledger.Locked&&need[selected]>packed[selected],"early check points at a missing item");

        // 9. Finish by hand, then count and seal only on an explicit confirmation.
        for(int guard=0;Difference()>=0&&guard<40;guard++){
            PickRow(Difference(),true);Use();Use();Use();
        }
        Must(service==Service.Check&&ShowRail&&!reviewing&&Difference()<0,"complete cart opens the check");
        yield return Shot("5-check");
        yield return Press(Key.Space);
        yield return Until(()=>reviewing&&Rested(),"count");
        var book=ledger;
        yield return Frames(60);
        Must(!book.Locked&&page==Page.Work&&reviewing,"never sealed without confirmation");
        yield return Shot("6-confirm");
        yield return Tap(MainX,MainY);
        yield return Until(()=>page==Page.Summary,"seal");
        Must(book.Locked&&points["S01"]==20&&misses==0&&!GuideBusy,"sealed with the full score");

        // 10. Exams, the circulating nurse and other cases.
        Home();exam=true;Begin("S");prep=8;Rebuild();Use();
        Must(IsStock&&!Guided&&ShowRail,"exam keeps the manual rail");
        PickRow(13,true);Must(amount==1,"exam reveals no quantity");
        yield return null;yield return Press(Key.Space);GuideMain();GuideUndo();
        yield return Frames(20);
        Must(!GuideBusy&&!FloorWalking&&carrying<0&&cartCount==0,"exam has no guided operation");
        Home();exam=false;Begin("C","C01");index=1;Rebuild();
        Must(IsStock&&!Guided,"circulating nurse unchanged");
        PickRow(1);Must(amount==1,"circulating nurse batch unchanged");
        foreach(var mode in new[]{Operation.RightAbdominal,Operation.RightLumbar}){
            Home();Begin("S","S01",mode);yield return null;yield return new WaitForEndOfFrame();
            Must(Guided&&ShowRail&&cartCount==0&&carrying<0&&!GuideBusy,"clean start "+mode);
            int first=selected;
            yield return Until(Rested,"idle "+mode);
            yield return Press(Key.Space);
            yield return Until(()=>FloorWalking||carrying==first,"walk "+mode);
        }
        // Switching the case in the middle of a command leaves nothing behind.
        Begin("S","S01",Operation.Prostate);
        Must(!GuideBusy&&!FloorWalking,"case switch voids the command");
        yield return Frames(50);
        Must(carrying<0&&cartCount==0&&ledger.InHand==0&&Rested(),"no batch survives a case switch");
        Home();
        Debug.Log("GUIDE PASS mouse fetch, space deliver, M009 1/2, double click, takeover, pause, put back, X, multi, cap, unconfirmed, surplus, early check, explicit seal, exam, roles, cases");
    }
    IEnumerator GuideCheckRun(){
        Application.logMessageReceived+=(m,stack,type)=>{if(type==LogType.Exception)Application.Quit(6);};
        Directory.CreateDirectory(CaptureDir);
        yield return null;
        var mode=InputSystem.settings.backgroundBehavior;
        InputSystem.settings.backgroundBehavior=InputSettings.BackgroundBehavior.IgnoreFocus;
        var kb=InputSystem.AddDevice<Keyboard>();
        var mouse=InputSystem.AddDevice<Mouse>();
        LabInput.replayMouse=mouse;LabInput.replayKeys=kb;
        yield return CheckGuide(mouse,kb);
        LabInput.replayMouse=null;LabInput.replayKeys=null;
        InputSystem.RemoveDevice(kb);InputSystem.RemoveDevice(mouse);
        InputSystem.settings.backgroundBehavior=mode;
        Application.Quit(0);
    }
#else
    IEnumerator GuideCheckRun(){yield break;}
#endif
}
