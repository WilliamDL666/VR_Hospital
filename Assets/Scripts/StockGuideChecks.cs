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
// -guidetest -guideall also completes all three cases via the desktop Space action.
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
        // Choose M009 through the real list. Paging must keep the list open,
        // and only clicking the row may restore the guided action deck.
        yield return Tap(1140,110);
        Must(!ShowRail&&!compactStock&&carrying<0,"empty hand opens the full list");
        yield return Tap(1167,456);
        Must(!ShowRail&&!compactStock&&StockPage==1,"page two stays open");
        yield return Tap(1082,366);
        Must(selected==8&&ShowRail&&pilot.face&&pilot.face.gameObject.activeInHierarchy&&
             !GuideBusy&&!FloorWalking&&carrying<0&&cartCount==0,"click M009 returns to the deck without fetching");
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

        // 4. Taking camera control during a scan cancels the dwell. The same
        // serial must remain in hand even after a full scan interval.
        var heldSerial=ledger.Labels(0,StockLedger.Place.Hand);
        yield return Press(Key.Space);
        yield return Until(()=>pilot.phase==GuidePhase.Dwell&&pilot.hold>0&&pilot.dwell>0,"reader before right mouse takeover");
        Must(!scanned&&pilot.target!=null&&Dist(pilot.target.pos,Reader)<.065f,"reader is active");
        InputSystem.QueueStateEvent(mouse,new MouseState{position=At(640,300),buttons=2,delta=new Vector2(150,-35)});
        yield return Frames(3);
        Must(!GuideBusy&&!FloorWalking&&!IsMoving&&!scanned,"right mouse stops the reader");
        InputSystem.QueueStateEvent(mouse,new MouseState{position=At(640,300)});
        yield return Until(Rested,"right mouse released");
        yield return Frames(35);
        Must(!scanned&&carrying==0&&ledger.InHand==1&&cartCount==2&&packed[0]==0&&
             ledger.Count(0,shelfPlace)==Limit-1&&ledger.Labels(0,StockLedger.Place.Hand)==heldSerial,
             "camera takeover keeps the same unscanned serial");

        // A second request can reach the reader again. Pausing there cannot load the cart.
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
        // Interrupt the actual hand animation before the pickup event.
        yield return Press(Key.Space);
        yield return Until(()=>pilot.phase==GuidePhase.Act&&IsMoving&&!pickedUp,"reach before pickup");
        Must(pilot.kind==GuideKind.Fetch&&carrying<0,"the hand has not touched the item");
        yield return Press(Key.Escape);
        Must(page==Page.Pause&&!IsMoving&&!GuideBusy&&carrying<0&&ledger.InHand==0&&
             ledger.Count(0,shelfPlace)==Limit&&cartCount==2&&packed[0]==0,"pause aborts the reach without taking stock");
        yield return Frames(20);
        yield return Press(Key.Escape);
        Must(page==Page.Work,"resume after interrupted reach");
        yield return Until(Rested,"rest after interrupted reach");
        yield return Frames(40);
        Must(!GuideBusy&&carrying<0&&ledger.InHand==0&&ledger.Count(0,shelfPlace)==Limit&&
             cartCount==2&&packed[0]==0,"resuming does not replay the interrupted pickup");
        yield return Press(Key.Space);
        yield return Until(()=>carrying==0&&Rested(),"fetch again");
        Must(ledger.InHand==1&&ledger.Count(0,shelfPlace)==Limit-1&&cartCount==2,"one pickup after retry");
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
        Debug.Log("GUIDE PASS mouse fetch, space deliver, M009 1/2, double click, takeover, pause, put back, X, multi, cap, unconfirmed, surplus, early check, explicit seal, exam, roles, cases, list click, camera takeover, interrupted reach");
    }
    // Leave all movement, aiming, hand animations, dwell timers and cooldowns
    // to the player loop. Shift is the regular desktop fast-walk modifier.
    IEnumerator CheckAllGuideCases(Keyboard kb,float runStart){
        foreach(var mode in new[]{Operation.Prostate,Operation.RightAbdominal,Operation.RightLumbar}){
            float caseStart=Time.realtimeSinceStartup;
            int presses=0,rows=0,units=0;
            void Check(bool condition,string detail){
                if(!condition)throw new InvalidOperationException("GUIDE ALL FAIL "+mode+" "+detail+
                    " row="+selected+" cart="+cartCount+" held="+carrying+" phase="+pilot.phase+
                    " page="+page+" at="+player.position+" note="+message);
            }
            bool Idle()=>!GuideBusy&&!IsMoving&&!FloorWalking&&!travel&&Time.unscaledTime>=pilot.restUntil;
            IEnumerator WaitFor(Func<bool> test,string detail){
                float until=Mathf.Min(runStart+585,Time.realtimeSinceStartup+22);
                while(!test()&&Time.realtimeSinceStartup<until)yield return null;
                Check(test(),detail+" timed out");
            }
            IEnumerator Space(){
                Check(page==Page.Work&&Guided&&ShowRail&&Idle(),"deck not ready");
                InputSystem.QueueStateEvent(kb,new KeyboardState(Key.LeftShift,Key.Space));
                presses++;
                yield return null;yield return new WaitForEndOfFrame();
                InputSystem.QueueStateEvent(kb,new KeyboardState(Key.LeftShift));
                yield return null;yield return new WaitForEndOfFrame();
                Check(GuideBusy,"Space did not start an operation");
            }

            Home();exam=false;Begin("S","S01",mode);
            yield return null;
            yield return WaitFor(Idle,"start");
            var book=ledger;
            var items=Task.items;
            Check(operation==mode&&book!=null&&!book.Locked&&cartCount==0&&book.InHand==0,"new case");
            for(int row=0;row<items.Length;row++){
                int qty=items[row].qty;
                if(qty<=0)continue;
                string id=items[row].id;
                Check(selected==row&&service==Service.Pick&&amount==qty&&packed[row]==0&&
                      book.Count(row,StockLedger.Place.Shelf)==Limit,"next requirement "+id);
                yield return Space();
                yield return WaitFor(()=>carrying==row&&Idle(),"fetch "+id);
                Check(!scanned&&book.InHand==qty&&cartCount==units&&
                      book.Count(row,StockLedger.Place.Shelf)==Limit-qty&&
                      Dist(player.position,Bin(row))<=2.02f,"shelf "+id);
                yield return Space();
                yield return WaitFor(()=>scanned||carrying<0||cartCount!=units,"scanner "+id);
                Check(scanned&&carrying==row&&book.InHand==qty&&cartCount==units&&
                      book.Count(row,StockLedger.Place.Cart)==0&&Dist(player.position,Reader)<=1.86f,
                      "label must be read before loading "+id);
                yield return WaitFor(()=>carrying<0&&Idle(),"place "+id);
                units+=qty;rows++;
                Check(!book.Locked&&book.InHand==0&&cartCount==units&&packed[row]==qty&&
                      book.Count(row,StockLedger.Place.Cart)==qty&&
                      Dist(player.position,TrayContact(Zone(row)))<=1.95f,"tray "+id);
            }
            Check(rows>0&&service==Service.Check&&!reviewing&&Difference()<0,"ready for audit");
            yield return Space();
            yield return WaitFor(()=>reviewing&&Idle(),"count");
            Check(!book.Locked&&page==Page.Work&&cartCount==units,"explicit confirmation required");
            yield return Space();
            yield return WaitFor(()=>page==Page.Summary,"seal");
            Check(book.Locked&&!GuideBusy&&book.InHand==0&&points["S01"]==20&&misses==0&&
                  presses==2*rows+2,"seal and final score");
            for(int row=0;row<items.Length;row++){
                int wanted=Mathf.Max(0,items[row].qty);
                Check(book.Count(row,StockLedger.Place.Cart)==wanted&&
                      book.Count(row,StockLedger.Place.Shelf)==Limit-wanted,"sealed quantity "+items[row].id);
            }
            Debug.Log("GUIDE ALL PASS "+mode+" rows="+rows+" units="+units+" Space="+presses+
                      " score="+points["S01"]+" seconds="+(Time.realtimeSinceStartup-caseStart).ToString("0.0"));
        }
        InputSystem.QueueStateEvent(kb,new KeyboardState());
        yield return null;
        Home();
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
        try{
            float runStart=Time.realtimeSinceStartup;
            yield return CheckGuide(mouse,kb);
            if(Viewer.Arg("-guideall"))yield return CheckAllGuideCases(kb,runStart);
        }finally{
            LabInput.replayMouse=null;LabInput.replayKeys=null;
            InputSystem.RemoveDevice(kb);InputSystem.RemoveDevice(mouse);
            InputSystem.settings.backgroundBehavior=mode;
        }
        Application.Quit(0);
    }
#else
    IEnumerator GuideCheckRun(){yield break;}
#endif
}
