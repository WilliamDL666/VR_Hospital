using System.Linq;
using UnityEngine;
using UnityEngine.UI;
using static PanelUI;
using static LabAssets;

// Guided desktop preparation for the scrub nurse's S01 cart. One click walks to the
// real shelf and picks the batch; a second click walks to the cart, reads the label and
// places it. Every step goes through the ordinary Spot actions (TakeBatch, ScanBatch,
// Settle, Audit), so the ledger, the journal and the score are the same as by hand.
public sealed partial class NursingLab {
    enum GuideKind {Fetch,Place,Audit}
    enum GuidePhase {Idle,Walk,Turn,Dwell,Act}
    sealed class GuideRun {
        public GuideKind kind;
        public GuidePhase phase;
        public bool request;
        public int row,qty,serial,retries,steps,mark;
        public StockLedger book;
        public TaskData task;
        public Spot target;
        public float dwell,hold,began,restUntil;
        public Text face,note;
        public Image bar;
        public bool Active=>phase!=GuidePhase.Idle;
    }
    readonly GuideRun pilot=new GuideRun();
    int rebuildSerial;
    const float MainWidth=232;
    // Training only. Exams, VR, the circulating nurse and renal positioning supplies keep the manual flow.
    bool Guided=>role=="S"&&!exam&&player!=null&&!player.vr&&IsStock&&Code=="S01";
    bool GuideBusy=>pilot.Active||pilot.request;
    int GuideFill(){
        if(ledger==null||need==null||need[selected]<=0)return 1;
        bool back=service==Service.Return;
        int gap=back?packed[selected]-need[selected]:need[selected]-packed[selected];
        return Mathf.Clamp(gap,1,Mathf.Max(1,Capacity));
    }
    // Only items with a confirmed quantity get a suggested batch. Pending rows stay at one.
    void DefaultBatch(){amount=Guided?GuideFill():1;}
    string GuideHint{get{
        bool back=service==Service.Return;
        string tray=Tray(Zone(selected));
        if(carrying>=0){
            bool shelf=back!=undoPending;
            return (shelf?"点“放回货架”送回原货位":back?"点“放回推车”放回 "+tray:"点“送到推车”读签并放入 "+tray)+"    "+ItemLabel;
        }
        return (back?"点“取回”到推车 "+tray+" 取回":"点“取 "+amount+" "+StockUnit+"”走到货架取物")+"    "+Task.items[selected].id+"  "+StockName;
    }}
    string GuideCaption{get{
        var g=pilot;
        if(g.target==null)return "";
        if(g.phase==GuidePhase.Walk)
            return "前往   "+g.target.name+"     "+(FloorWalking?walkRemaining:Dist(player.position,g.target.pos)).ToString("0.0")+" 米     ·     WASD 接管";
        if(g.phase==GuidePhase.Dwell&&g.hold>0)return (g.kind==GuideKind.Audit?"清点中   ":"读签中   ")+g.target.name;
        return "正在操作   "+g.target.name;
    }}
    int GuideMark()=>(carrying+1)*64+(scanned?1:0)+(undoPending?2:0)+(reviewing?4:0)+(int)service*8+cartCount*4096;
    void GuideFace(){
        var g=pilot;
        if(!g.face)return;
        bool back=service==Service.Return;
        string tray=Tray(Zone(selected));
        string a,b;
        if(g.Active){
            a="取消";
            b=g.phase==GuidePhase.Walk?"步行中，WASD 可随时接管":g.phase==GuidePhase.Dwell&&g.hold>0?(g.kind==GuideKind.Audit?"正在核对推车":"读签器识别中"):"正在操作";
        }else if(service==Service.Check){
            a=reviewing?"确认封车":"清点推车";
            b=reviewing?"封车后清单锁定，不可修改":"走到读签器清点车内物品";
        }else if(carrying>=0){
            bool shelf=back!=undoPending;
            a=shelf?"放回货架":back?"放回推车":"送到推车";
            b=shelf?"送回 "+Task.items[selected].id+" 原货位":back||scanned?"放入 "+tray:"读签后放入 "+tray;
        }else if(Capacity<=0){
            a=back?"车内没有此物":"货位已取空";
            b="请改选其他物品";
        }else{
            a=(back?"取回 ":"取 ")+amount+" "+StockUnit;
            b=back?"走到推车 "+tray+" 取回":"走到货架，伸手取物";
        }
        g.face.text=a;
        g.note.text=b;
        if(g.bar&&!(g.phase==GuidePhase.Dwell&&g.hold>0))g.bar.rectTransform.sizeDelta=new Vector2(0,4);
    }
    void GuideStop(string why=null,bool bad=false,bool keepMotion=false){
        var g=pilot;
        bool was=g.Active||g.request;
        g.request=false;
        if(g.Active){
            g.phase=GuidePhase.Idle;g.target=null;g.dwell=0;
            if(!keepMotion){if(FloorWalking)CancelWalk();travel=false;}
        }
        if(!was)return;
        g.restUntil=Time.unscaledTime+.3f;
        GuideFace();
        if(why!=null)Pop(why,bad);
    }
    // The single main operation. Repeated presses never queue a second batch.
    void GuideMain(){
        var g=pilot;
        if(!Guided||!ShowRail||page!=Page.Work)return;
        float now=Time.unscaledTime;
        if(g.Active){
            if(now-g.began<.4f)return;
            GuideStop("已取消，可手动操作或再次点击");return;
        }
        if(now<g.restUntil||g.request)return;
        g.request=true;
    }
    void GuideUndo(){
        if(!Guided||GuideBusy||carrying<0||Time.unscaledTime<pilot.restUntil)return;
        if(!undoPending)CancelBatch();
        pilot.request=true;
    }
    void GuideBrowse(int dir){
        if(carrying>=0){Pop("手中批次已锁定，先放下或送回原位",true);return;}
        int n=packed.Length,k=selected;
        for(int i=0;i<n;i++){
            k=(k+dir+n)%n;
            if(service!=Service.Return||packed[k]>0)break;
        }
        PickRow(k,true);
    }
    void GuideBegin(){
        var g=pilot;
        if(busy||IsMoving||ledger.Locked)return;
        stockIntroDismissed=true;
        if(service==Service.Check){
            if(carrying>=0||cartCount==0){Pop("先配物并清空手中物品",true);return;}
            g.kind=GuideKind.Audit;
        }else if(carrying>=0)g.kind=GuideKind.Place;
        else{
            if(Capacity<=0){Pop(service==Service.Return?"该物品不在推车上":"货位已取空，请改选",true);return;}
            if(amount>Capacity)amount=Capacity;
            g.kind=GuideKind.Fetch;
        }
        g.row=selected;g.qty=amount;g.book=ledger;g.task=Task;g.serial=rebuildSerial;
        g.steps=0;g.began=Time.unscaledTime;
        GuideAdvance();
    }
    void GuideAdvance(){
        var g=pilot;
        g.target=Best;g.retries=0;g.dwell=g.hold=0;
        if(g.target==null){GuideStop("当前没有可执行的操作",true);return;}
        g.phase=GuidePhase.Walk;
        if(!CanOperate(g.target)&&!GuideWalk()){GuideStop("路线受阻，请用 WASD 走近后再试",true);return;}
        GuideFace();
    }
    // Same planners as a floor click and the G key. Never a teleport.
    bool GuideWalk(){
        travel=false;
        if(PlotWalk(default,pilot.target))return true;
        if(Best!=pilot.target)return false;
        Approach(false,true);
        return travel;
    }
    bool GuideDone(){
        switch(pilot.kind){
            case GuideKind.Fetch:return carrying==pilot.row;
            case GuideKind.Place:return carrying<0;
            default:return true;
        }
    }
    bool GuideTakeover=>player.move.sqrMagnitude>.01f||player.cancel||LabInput.GetMouseButton(1)
        ||LabInput.GetKey(KeyCode.LeftArrow)||LabInput.GetKey(KeyCode.RightArrow)
        ||LabInput.GetKey(KeyCode.UpArrow)||LabInput.GetKey(KeyCode.DownArrow);
    bool GuideFacing(Spot target){
        if(!CanOperate(target))return false;
        Vector3 heading=(target.pos-player.position).normalized;
        // The normal desktop look clamp limits pitch on the bottom shelf.
        // Allow for that clamp but never actuate an off-screen item.
        return Vector3.Dot(player.eye.transform.forward,heading)>.926f;
    }
    // While hands animate, the ordinary Update loop bypasses the HUD. Handle
    // takeover here too, including the frame right before the hand touches.
    // Once a Spot has fired, its ledger transaction is final. Stop the chain
    // without reversing or repeating that transaction.
    bool GuideInterrupted(){
        var g=pilot;
        if(g.phase!=GuidePhase.Act||active!=g.target)return false;
        bool manual=player.back||GuideTakeover||player.go||player.secondary;
        bool stopButton=Time.unscaledTime-g.began>.4f&&
            (player.down||LabInput.GetKeyDown(KeyCode.Space)||LabInput.GetKeyDown(KeyCode.Return));
        bool stale=page!=Page.Work||ledger!=g.book||Task!=g.task||!Guided||
            (!pickedUp&&(rebuildSerial!=g.serial||selected!=g.row||amount!=g.qty||!GuideFacing(g.target)));
        if(!manual&&!stopButton&&!stale)return false;
        active=null;armReach=act=actionClock=0;
        EndDwell();GuideStop();requireRelease=player.held;
        if(page==Page.Work){
            if(player.back)Pause();
            else if(player.cancel&&carrying>=0)CancelBatch();
            else {Follow();Animate();Pop("已停止引导，可继续手动操作");}
        }
        return true;
    }
    void GuideTick(bool uiHit){
        var g=pilot;
        if(!g.Active&&!g.request)return;
        if(!Guided||!ShowRail||page!=Page.Work||ledger==null){GuideStop();return;}
        if(GuideTakeover||player.down&&!uiHit){GuideStop("已交还手动操作");return;}
        if(player.go||player.secondary){GuideStop(null,false,true);return;}
        if(g.request){g.request=false;GuideBegin();return;}
        if(g.phase==GuidePhase.Act){
            if(IsMoving)return;
            if(ledger!=g.book||Task!=g.task){GuideStop();return;}
            if(GuideDone()){
                g.phase=GuidePhase.Idle;g.target=null;g.restUntil=Time.unscaledTime+.45f;GuideFace();return;
            }
            // Only a successful read can chain into placing this same batch.
            if(g.kind!=GuideKind.Place||!scanned||undoPending||carrying!=g.row||
               selected!=g.row||amount!=g.qty||ledger.InHand!=g.qty||
               g.serial+1!=rebuildSerial||GuideMark()==g.mark||++g.steps>1){GuideStop();return;}
            g.serial=rebuildSerial;
            GuideAdvance();return;
        }
        // A pause, a new selection, another batch size or a different task voids the command.
        if(g.serial!=rebuildSerial||selected!=g.row||amount!=g.qty||ledger!=g.book||Task!=g.task||busy||!targets.Contains(g.target)){GuideStop();return;}
        switch(g.phase){
        case GuidePhase.Walk:
            if(FloorWalking||travel)return;
            walkNoticeUntil=0;
            if(!CanOperate(g.target)){
                if(++g.retries>3||!GuideWalk())GuideStop("路线受阻，请用 WASD 走近后再试",true);
                return;
            }
            if(Intersect(new Ray(player.position,player.eye.transform.forward),out _)!=g.target)
                StartTravel(Flat(player.position),g.target.pos,true);
            g.phase=GuidePhase.Turn;return;
        case GuidePhase.Turn:
            if(travel)return;
            g.dwell=0;g.hold=dwellSeconds.TryGetValue(g.target,out float seconds)?seconds:0;
            g.phase=GuidePhase.Dwell;GuideFace();return;
        case GuidePhase.Dwell:
            if(!GuideFacing(g.target)){GuideStop("目标已离开视野，请重新对准或再按空格");return;}
            if(g.hold>0){
                g.dwell+=Delta;
                if(g.bar)g.bar.rectTransform.sizeDelta=new Vector2(MainWidth*Mathf.Clamp01(g.dwell/g.hold),4);
                if(g.dwell<g.hold)return;
            }
            // Role, task, batch and distance were checked above; StartAction checks reach again,
            // and the Spot wrapper checks the page and target once more when the hand lands.
            g.mark=GuideMark();
            StartAction(g.target);
            if(!IsMoving){GuideStop("请调整站位后再试",true);return;}
            g.phase=GuidePhase.Act;
            if(g.bar)g.bar.rectTransform.sizeDelta=new Vector2(0,4);
            return;
        }
    }
    void GuideDeck(int complete,int required){
        compactStock=true;
        StockIntro();
        var g=pilot;
        var list=ui.Tile(1043,86,212,50,FoldStock,0x203847,.89f);
        ui.Icon(Glyph.List,14,11,27,Mint,list);
        ui.Label("完整清单   "+cartCount+" 件",46,0,140,49,17,White,true,Mid,list);
        ui.Icon(Glyph.Plus,180,15,19,White,list);
        ui.Panel(112,612,1056,94,0x172E3C,.9f);
        bool check=service==Service.Check,holding=carrying>=0,back=service==Service.Return;
        if(check){
            int wrong=Enumerable.Range(0,need.Length).Count(k=>need[k]>0&&need[k]!=packed[k]);
            ui.Icon(Glyph.Cart,134,636,44,Mint);
            ui.Label(reviewing?"清点完成":"核对推车",196,618,380,30,19,White,true);
            ui.Label("车内 "+cartCount+" 件      已配齐 "+complete+" / "+required+" 种",196,647,560,24,15,Mint,true);
            ui.Label(reviewing?"封车后清单与成绩锁定，不可再修改。确认无误后再封车。":
                wrong>0?"还有 "+wrong+" 种数量不符，清点时会定位到问题物品，可继续修正":"数量已齐，清点后由你确认封车",
                196,672,570,26,14,reviewing||wrong>0?Amber:Muted);
        }else{
            var row=Task.items[selected];
            bool graded=need[selected]>0;
            bool ok=graded&&packed[selected]==need[selected];
            if(!holding){
                ui.GlyphKey(Glyph.Back,"上一种",116,637,()=>GuideBrowse(-1),Mint);
                ui.GlyphKey(Glyph.More,"下一种",278,637,()=>GuideBrowse(1),Mint);
            }
            var slot=ui.Round(162,620,114,78,0x41535E,1);
            ui.StockThumbnail(selected,3,8,108,62,slot.transform);
            ui.Label(row.id+"   "+row.name,326,618,252,30,19,White,true);
            ui.Label(packets[selected].Size+"    "+Tray(Zone(selected)),326,647,252,24,14,Muted);
            ui.Label("已配齐 "+complete+" / "+required+" 种",326,672,252,26,15,Mint,true);
            ui.Label("车内 "+packed[selected]+(graded?" / 应备 "+need[selected]+" "+row.unit:" "+row.unit+"    数量待核"),
                584,618,ok?160:186,32,18,ok?Mint:graded&&packed[selected]>need[selected]?Amber:White,true);
            if(ok)ui.Icon(Glyph.Check,748,624,19,Mint);
            if(holding)ui.Label("手中 "+amount+" "+StockUnit+(scanned?"    已读签":""),584,654,186,40,17,Mint,true);
            else{
                ui.Label(back?"取回":"本批",584,654,44,40,15,Muted,false,Mid);
                ui.GlyphKey(Glyph.Minus,"减少",628,652,()=>ChangeBatch(amount-1),Mint);
                batchValue=ui.Label(Capacity==0?"0":amount.ToString(),672,652,52,44,22,White,true,Mid);
                ui.GlyphKey(Glyph.Plus,"增加",724,652,()=>ChangeBatch(amount+1),Mint);
            }
        }
        // The main button never moves between states.
        var main=ui.Tile(780,620,MainWidth,58,GuideMain,check&&reviewing?0xA9701C:0x05AE99,.98f);
        g.face=ui.Label("",4,0,MainWidth-62,56,21,White,true,Mid,main);
        var keycap=ui.Round(MainWidth-65,14,53,29,0x075E5C,.82f,main);
        ui.Label("空格",0,0,53,28,15,White,true,Mid,keycap.transform);
        g.bar=ui.Box(0,54,0,4,White,.95f,main);
        g.note=ui.Label("",780,682,MainWidth,22,13,Muted,false,Mid);
        ui.Primary(GuideMain);
        void Minor(string label,float x,float y,float w,System.Action run){
            var key=ui.Tile(x,y,w,34,run,0x486472,1,true);
            ui.Label(label,2,0,w-4,33,14,White,true,Mid,key);
        }
        if(check){
            Minor("返回配物",1022,620,136,()=>PickMode(Service.Pick));
            Minor("退货",1022,662,136,()=>PickMode(Service.Return));
        }else if(holding){
            Minor("查看标签   I",1022,620,136,InspectStock);
            if(undoPending)Minor("继续搬运   "+ReturnKey,1022,662,136,CancelBatch);
            else Minor((back?"放回推车   ":"放回原位   ")+ReturnKey,1022,662,136,GuideUndo);
        }else{
            Minor("查看实物   I",1022,620,136,InspectStock);
            Minor(back?"配物":"退货",1022,662,66,()=>PickMode(back?Service.Pick:Service.Return));
            Minor("核对  T",1092,662,66,()=>PickMode(Service.Check));
        }
        GuideFace();
    }
}
