using System;
using System.Linq;
using UnityEngine;
using static PanelUI;
using static LabAssets;

public sealed partial class NursingLab {
    const int StockPageSize=5, Limit=20;
    int[] packed,need;
    int selected,amount=1;
    enum Service {Pick,Return,Check}
    Service service;
    Transform specimen;
    UnityEngine.UI.Text batchValue;
    float zoom=1;
    bool IsStock=>Task!=null&&Task.kind=="cart"&&!AtBrief&&!AtBed;
    // Desktop S01 exams keep physical tray labels, but never pair a SKU
    // with its correct destination in the HUD. Keep VR and C01 unchanged.
    bool HideStockTrayHint=>exam&&role=="S"&&!player.vr&&Code=="S01";
    string ReturnKey=>player.vr?"Y":"X";
    string InteractKey=>player.vr?"扳机":"E";
    Vector3 Trolley=>role=="C"?V(-.35f,1.01f,-2.633f):V(.26f,1.04f,.032f);
    Vector3 Bin(int i){
        if(role=="S")return SlotCenter(i)+TowardAisle(i)*.246f;
        if(RenalSupplies)return RenalBin(i);
        bool c=role=="C";int cols=c?2:6;
        return V((c?-2.51f:-2.41f)+(i%cols-(cols-1)*.5f)*(c?.84f:.65f),
            (c?.75f:.35f)+((c?1:4)-i/cols)*.405f,c?-2.17f:1.572f);
    }
    StockLedger ledger;
    bool scanned,undoPending,reviewing;
    string StockUnit=>Task.items[selected].unit??"件";
    int Zone(int row)=>role=="S"?Math.Min(2,row/10):RenalSupplies?row/4:row/2;
    int Zones=>role=="S"||RenalSupplies?3:2;
    string TrayName(int zone)=>RenalSupplies?new[]{"A　01–04","B　05–08","C　09–11"}[zone]:role=="S"?new[]{"A　01–10","B　11–20","C　21–40"}[zone]:new[]{"A　01–02","B　03–04"}[zone];
    string Tray(int i)=>((char)('A'+i)).ToString()+" 区";
    Vector3 Bay(int i)=>Trolley+V((i-(Zones-1)*.5f)*.32f,.02f,.182f);
    Vector3 TrayContact(int i)=>Bay(i)+V(0,-.058f,-.058f);
    Vector3 Reader=>Trolley+V(-.461f,.284f,.261f);
    int[] tint={0x168D83,0x2E6C9D,0x8E6340};
    void ResetStock(){
        GuideStop();
        stockIntroDismissed=false;
        compactStock=false;railStock=true;checkPage=0;ledger=null;packed=need=null;amount=1;selected=cartCount=0;service=Service.Pick;
        scanned=undoPending=reviewing=false;
        ClearNode(ref specimen);
    }
    void InitStock(){
        if(ledger!=null)return;
        var items=Task.items;packed=new int[items.Length];need=new int[items.Length];
        ledger=new StockLedger(items,Limit);
        for(int i=0;i<need.Length;i++)need[i]=items[i].qty>0?items[i].qty:role=="C"?1+i%2:0;
        if(Guided){int first=Difference();if(first>=0)selected=first;}
        DefaultBatch();
        LogStep(Renal?(role=="S"?"肾部分切除术 · 未核定项不计数量分":"肾部分切除术 · 体位用品 11 类 17 件"):role=="S"?"四臂模拟任务 · 未核定项不计数量分":"体位用品 · 数量使用模拟参数");
    }
    int Difference(){for(int i=0;i<need.Length;i++)if(need[i]>0&&need[i]!=packed[i])return i;return -1;}
    int Capacity=>ledger.Count(selected,service==Service.Return?StockLedger.Place.Cart:StockLedger.Place.Shelf);
    string StockName=>Task.items[selected].name;
    string Required(int i)=>need[i]>0?need[i].ToString():"待核";
    string ItemLabel=>Task.items[selected].id+"  "+StockName+" × "+amount+StockUnit;
    string PickHint=>service==Service.Return?(HideStockTrayHint?"从推车取回   ":"从 "+Tray(Zone(selected))+" 取回   ")+ItemLabel:
        "拿取   "+ItemLabel+(exam?"":need[selected]>0?"     车内 "+packed[selected]+" / "+Required(selected)+StockUnit:"    数量待核");
    void PickRow(int i,bool rail=false){
        if(carrying>=0){Pop("手中批次已锁定，先放下或送回原位",true);return;}
        if(service==Service.Check)service=Service.Pick;
        stockIntroDismissed=true;railStock=rail;compactStock=rail;selected=i;DefaultBatch();reviewing=false;Rebuild();
    }
    void PickMode(Service mode){
        if(carrying>=0){Pop("请先放下手中物品",true);return;}
        if(mode!=Service.Pick&&cartCount==0){Pop("推车为空，请先配物",true);return;}
        bool deck=Guided&&railStock;
        if(mode!=Service.Pick&&!deck)railStock=compactStock=false;
        if(mode==Service.Return&&packed[selected]==0){
            int over=deck?Enumerable.Range(0,need.Length).Where(k=>need[k]>0&&packed[k]>need[k]).DefaultIfEmpty(-1).First():-1;
            selected=over>=0?over:Array.FindIndex(packed,n=>n>0);
        }
        if(deck&&mode==Service.Pick&&service!=Service.Pick){
            int lack=Enumerable.Range(0,need.Length).Where(k=>need[k]>packed[k]).DefaultIfEmpty(-1).First();
            if(lack>=0)selected=lack;
        }
        checkPage=0;reviewing=false;service=mode;DefaultBatch();Rebuild();
    }
    void ChangeBatch(int n){
        if(carrying>=0){Pop("手中物品已锁定，送回原位后可调整",true);return;}
        if(service==Service.Check)return;
        if(Capacity<=0){Pop(service==Service.Return?"该物品不在推车上":"货位已取空",true);return;}
        amount=Mathf.Clamp(n,1,Capacity);
        stockIntroDismissed=true;
        if(n>Capacity)Pop("数量上限 "+Capacity+StockUnit,true);
        if(batchValue)batchValue.text=amount.ToString();
        guide.text=objective=Guided&&ShowRail?GuideHint:PickHint;
        GuideFace();
    }
    void StockMismatch(string reason){
        LogFlag(reason,0);Pop(reason,true);
    }
    void CountPhysical(){
        cartCount=0;
        for(int j=0;j<packed.Length;j++){
            packed[j]=ledger.Count(j,StockLedger.Place.Cart);cartCount+=packed[j];
        }
    }
    void TakeBatch(int i){
        if(carrying>=0||service==Service.Check)return;
        if(i!=selected){StockMismatch("货位不符，已选 "+Task.items[selected].id+"，对准的是 "+Task.items[i].id);return;}
        if(!ledger.Pick(i,amount,service==Service.Return)){StockMismatch("可用数量不足，请重新核对");return;}
        scanned=undoPending=false;carrying=i;CountPhysical();
        LogStep((service==Service.Return?"推车取回 ":"货架拿取 ")+ItemLabel+"  "+ledger.Labels(i,StockLedger.Place.Hand));
        Rebuild();Pop("手中  "+StockName+" × "+amount+StockUnit);
    }
    void ScanBatch(){
        if(carrying<0||scanned||undoPending||service!=Service.Pick||amount!=ledger.InHand)return;
        scanned=true;LogStep("读签核对 "+ItemLabel+" → "+Tray(Zone(selected)));
        Rebuild();Sound(4);Pop("标签已读   "+Task.items[selected].id+(HideStockTrayHint?"":"    "+Tray(Zone(selected))));
    }
    void CancelBatch(){
        if(carrying<0)return;
        undoPending=!undoPending;Rebuild();
        Pop(undoPending?"请把手中实物放回原位置":"继续本次搬运");
    }
    void Settle(int i,bool undo=false){
        if(i!=selected||carrying!=i){StockMismatch("退回货位不符，请看原物编号");return;}
        bool returning=service==Service.Return;
        if(!returning&&!undo&&!scanned){StockMismatch("先在推车左侧读签");return;}
        if(!ledger.PlaceAt(i,returning,undo))return;
        CountPhysical();
        var action=undo?"撤销并归位":returning?"退回原位":"分区入车";
        LogStep(action+" "+ItemLabel+"  车内 "+packed[i]+StockUnit);
        string report=action+"  "+StockName+" × "+amount+StockUnit;
        amount=1;carrying=-1;service=Service.Pick;scanned=undoPending=false;
        if(!exam&&!undo){
            int diff=Difference();
            bool deck=Guided&&railStock;
            if(diff<0){service=Service.Check;if(!deck)railStock=compactStock=false;}
            else{
                // Guided training stays on a row that was just overfilled, so the surplus can go straight back.
                selected=need[i]>0&&(packed[i]<need[i]||deck&&packed[i]>need[i])?i:diff;
                if(packed[selected]>need[selected]){service=Service.Return;if(!deck)railStock=compactStock=false;}
            }
        }
        DefaultBatch();
        Rebuild();Pop(report);
    }

    void Audit(){
        if(carrying>=0||service!=Service.Check||ledger.Locked||cartCount==0){Pop("先配物并清空手中物品",true);return;}
        int i=Difference();
        if(i>=0&&(!exam||RenalSupplies)){
            selected=i;service=packed[i]>need[i]?Service.Return:Service.Pick;DefaultBatch();
            var reason=StockName+"  车内 "+packed[i]+" / 应备 "+need[i];
            reviewing=false;Rebuild();
            if(exam)Error("数量不符，未封车。请复核 "+Task.items[i].id);else StockMismatch(reason);
            return;
        }
        if(!reviewing){reviewing=true;Rebuild();LogStep("清点推车 "+cartCount+" 件");return;}
        var q=Task;
        if(!ledger.Seal())return;
        var errorsFound=Enumerable.Range(0,need.Length).Where(k=>need[k]>0&&need[k]!=packed[k]).ToList();
        int graded=need.Count(n=>n>0);
        float loss=q.points/Math.Max(graded,1);
        foreach(int k in errorsFound){
            errors[Code]++;misses++;
            LogFlag(q.items[k].id+" "+q.items[k].name+"  实配 "+packed[k]+" / 应备 "+need[k],loss);
        }
        if(!RenalSupplies)deducted=graded>0?q.points*errorsFound.Count/graded:0;
        for(int j=0;j<packed.Length;j++)if(packed[j]>0)
            LogStep("封车 "+Task.items[j].name+" × "+packed[j]+"  "+ledger.Labels(j,StockLedger.Place.Cart)+(need[j]==0?"  待核不计分":""));
        FreezeLoad();
        if(role=="C"){Rebuild();Pop("清单已锁定，按编号逐件交接");}
        else Finish();
    }
    void Stock(){
        InitStock();RefreshPackets();var items=Task.items;
        if(RenalSupplies){RenalRack();RenalCart(RenalCartOrigin);}
        int count=Enumerable.Range(0,need.Length).Count(i=>need[i]>0&&need[i]==packed[i]);
        var row=items[selected];int zone=Zone(selected);
        DrawTrolley();
        if(service==Service.Check){
            objective=reviewing?"清点完成   按住读签器 0.65 秒封车，封车后不可改动":"走到推车左侧，操作读签器清点车内物品";
            Add(reviewing?"确认封车":"清点推车",Reader,Audit,true,.137f,1.86f,reviewing?.65f:.25f);
        }else if(carrying>=0){
            bool returning=service==Service.Return;
            bool shelf=returning!=undoPending;
            objective=shelf?"送回原位    "+ItemLabel:!returning&&!scanned?"按住推车左侧读签器    "+ItemLabel:
                (HideStockTrayHint?"放入推车":"放入推车 "+Tray(zone))+"    "+ItemLabel;
            CarryBatch(row.id);
            if(!returning&&!scanned&&!undoPending)Add("读取标签",Reader,ScanBatch,true,.134f,1.86f,.32f);
            for(int j=0;j<Zones;j++){
                int k=j;
                Add(Tray(k)+(returning?" 放回":" 放入"),TrayContact(k),()=>{
                    if(k!=zone){StockMismatch("分区不符，请核对推车编号");return;}
                    if(undoPending&&!returning){Pop("请将这批物品退回货架",true);return;}
                    Settle(selected,returning);
                },!shelf&&k==zone&&(returning||scanned),.135f);
            }
            for(int j=0;j<items.Length;j++){
                int k=j;
                Add(items[k].id+" 归位",Bin(k),()=>{
                    if(k!=selected){StockMismatch("原货位是 "+row.id+"，不能放入 "+items[k].id);return;}
                    if(returning&&undoPending){Pop("请将这批物品放回车内",true);return;}
                    Settle(k,!returning);
                },shelf&&j==selected,.194f,2.02f);
            }
        }else if(service==Service.Return){
            objective=PickHint;
            for(int j=0;j<Zones;j++){
                int k=j;
                Add(Tray(k)+" 取回",TrayContact(k),()=>{if(k!=zone)StockMismatch("所选物品不在这个分区");else TakeBatch(selected);},k==zone,.14f);
            }
        }else{
            objective=PickHint;
            for(int j=0;j<items.Length;j++){
                int k=j;
                Add(items[k].id+" "+items[k].name,Bin(k),()=>TakeBatch(k),k==selected,.194f,2.02f);
            }
        }
        if(Guided&&ShowRail)objective=service!=Service.Check?GuideHint:reviewing?"清点完成    点“确认封车”后清单锁定，封车后不可改动":"点“清点推车”走到读签器，清点车内物品";
        StockPanel(count,need.Count(n=>n>0));
    }
    Font trayFont;
    void TagPlate(string content,Vector3 position,float height,int color=White,float angle=0){
        if(!trayFont)trayFont=Resources.Load<Font>("LabCJK");
        var label=Node("ID plate",stations,position);
        label.localRotation=Quaternion.Euler(angle,0,0);
        var tx=label.gameObject.AddComponent<TextMesh>();
        tx.font=trayFont;tx.fontSize=54;tx.characterSize=height*10f/54;
        tx.color=Tint(color);tx.anchor=TextAnchor.MiddleCenter;tx.alignment=TextAlignment.Center;
        tx.GetComponent<MeshRenderer>().sharedMaterial=trayFont.material;
        tx.text=content;
    }
    void SealedTrolley(){
        var pos=V(.26f,1.091f,.23f);
        Block(pos,V(.725f,.316f,.47f),0x427881);
        Block(pos+V(0,.156f,0),V(.747f,.052f,.494f),0x92CDD2);
        Block(pos-V(0,0,.242f),V(.552f,.136f,.016f),Ice);
        TagPlate("已封车    "+SealedCount+" 件",pos-V(0,0,.255f),.054f,Ink);
        if(!AtDoor||carrying<0)Piece("miniPack",pos+V(0,.208f,-.07f));
    }
    Transform readerLight;
    void MoveScanLine(){
        float t=.5f+.5f*Mathf.Sin(Time.unscaledTime*3);
        if(pressedSpot!=null&&Dist(pressedSpot.pos,Reader)<.065f&&dwellSeconds.TryGetValue(pressedSpot,out float duration))
            t=Mathf.Clamp01(holdTime/duration);
        if(pilot.phase==GuidePhase.Dwell&&pilot.hold>0&&pilot.target!=null&&Dist(pilot.target.pos,Reader)<.065f)
            t=Mathf.Clamp01(pilot.dwell/pilot.hold);
        readerLight.localPosition=Reader+V(0,.031f-.066f*t,-.050f);
    }
    void ReaderModel(){
        bool done=scanned||reviewing;
        if(role=="S")Piece("st9Reader",Reader);
        else{
        Block(Reader+V(0,-.183f,.022f),V(.034f,.352f,.052f),0x445A69);
        Block(Reader+V(0,-.254f,.022f),V(.051f,.162f,.065f),0xAAC1C9);
        Block(Reader+V(0,-.169f,.022f),V(.054f,.012f,.067f),Ink);
        Block(Reader+V(0,0,.036f),V(.103f,.108f,.064f),0x536A74);
        Block(Reader,V(.229f,.174f,.05f),0x77919D);
        Block(Reader-V(0,0,.008f),V(.222f,.166f,.052f),Night);
        }
        Block(Reader-V(0,0,.036f),V(.191f,.139f,.008f),done?Pine:Slate);
        for(int sign=-1;sign<=1;sign+=2){
            Block(Reader+V(sign*.103f,.071f,-.036f),V(.005f,.005f,.005f),MetalShade,PrimitiveType.Sphere);
            Block(Reader+V(sign*.103f,-.071f,-.036f),V(.005f,.005f,.005f),MetalShade,PrimitiveType.Sphere);
        }
        TagPlate(done?(reviewing?"清点完成":Task.items[selected].id+"    × "+amount):"物品读签",Reader+V(0,.049f,-.044f),.022f,done?Mint:White);
        readerLight=null;
        if(done){
            Block(Reader+V(-.029f,-.013f,-.044f),V(.04f,.009f,.004f),Mint).localRotation=Quaternion.Euler(0,0,-42);
            Block(Reader+V(.014f,-.002f,-.044f),V(.079f,.009f,.004f),Mint).localRotation=Quaternion.Euler(0,0,42);
        }else{
            for(int i=0;i<23;i++)Block(Reader+V((i-11)*.0062f,-.003f,-.043f),V(.0014f+.0011f*(i%3),.056f,.004f),Ice);
            readerLight=Block(Reader+V(0,0,-.05f),V(.169f,.005f,.003f),Mint);
        }
        Block(Reader+V(0,-.055f,-.043f),V(.146f,.004f,.004f),done?Mint:Muted);
    }
    void DrawTrolley(){
        ReaderModel();
        for(int z=0;z<Zones;z++){
            int total=0,last=-1;
            for(int j=0;j<packed.Length;j++)if(Zone(j)==z&&packed[j]>0){total+=packed[j];last=j;}
            Vector3 spot=Bay(z);
            if(role=="S"){
                bool on=!exam&&z==Zone(selected)&&(scanned||service==Service.Return&&carrying<0);
                Block(spot+V(0,-.103f,-.216f),V(.274f,.043f,.009f),on?Pine:tint[z]);
                TagPlate(TrayName(z)+"  ·  "+total,spot+V(0,-.103f,-.222f),.027f);
                if(on)Block(spot+V(0,-.075f,-.217f),V(.289f,.006f,.007f),Mint);
                PackedZone(z,spot,last);continue;
            }
            Block(spot+V(0,-.101f,-.04f),V(.304f,.028f,.338f),tint[z]);
            Block(spot+V(0,-.068f,-.192f),V(.305f,.089f,.018f),tint[z]);
            TagPlate(TrayName(z)+"  ·  "+total,spot+V(0,-.068f,-.205f),.034f);
            bool active=!exam&&z==Zone(selected)&&(scanned||service==Service.Return&&carrying<0);
            Block(spot+V(0,-.027f,-.204f),V(.292f,.006f,.006f),active?Mint:MetalShade);
            for(int edge=-1;edge<=1;edge+=2){
                Block(spot+V(edge*.148f,-.069f,-.039f),V(.006f,.054f,.299f),tint[z]);
                Block(spot+V(edge*.148f,-.041f,-.039f),V(.006f,.004f,.297f),active?Mint:MetalShade);
            }
            
            if(RenalSupplies){RenalLoad(z,spot);continue;}
            for(int n=0;n<Math.Min(total,5);n++)Piece("miniPack",spot+V(0,-.065f+n*.047f,.022f),1.04f);
            if(last>=0){
                if(Zone(selected)==z&&packed[selected]>0)last=selected;
                Piece(Task.items[last].id,spot+V(0,-.042f+Math.Min(total,5)*.047f,.026f),.37f);
            }
        }
    }
    void AdjustKeys(){
        UpdateStockIntro();
        if(player.vr)return;
        if(Task?.kind=="identify"&&step==1&&LabInput.GetKeyDown(KeyCode.I)){InspectTip(int.Parse(Task.model.Substring(1)));return;}
        if(!IsStock||page!=Page.Work)return;
        if(LabInput.GetKeyDown(KeyCode.B)){FoldStock();return;}
        if(LabInput.GetKeyDown(KeyCode.I)){InspectStock();return;}
        bool overStock=ShowRail?!Guided&&new Rect(19,602,878,106).Contains(ui.pointer):!compactStock&&StockRows.Contains(ui.pointer);
        if(overStock&&carrying<0&&page==Page.Work){
            float wheel=LabInput.mouseScrollDelta.y;
            if(Mathf.Abs(wheel)>.01f&&Time.unscaledTime>pagingUntil){
                pagingUntil=Time.unscaledTime+.16f;
                TurnPage(wheel>0?-1:1);return;
            }
        }
        if(LabInput.GetKeyDown(KeyCode.T)){PickMode(Service.Check);return;}
        if(LabInput.GetKeyDown(KeyCode.Minus)||LabInput.GetKeyDown(KeyCode.KeypadMinus))ChangeBatch(amount-1);
        else if(LabInput.GetKeyDown(KeyCode.Equals)||LabInput.GetKeyDown(KeyCode.KeypadPlus))ChangeBatch(amount+1);
        else for(int i=1;i<=9;i++){
            if(LabInput.GetKeyDown((KeyCode)((int)KeyCode.Alpha0+i))||LabInput.GetKeyDown((KeyCode)((int)KeyCode.Keypad0+i))){ChangeBatch(i);break;}
        }
    }
    void CarryBatch(string id){
        ClearNode(ref carried);carried=Node("Hand batch",transform);
        if(role=="S"){HoldPackets();Follow();return;}
        if(RenalSupplies){RenalCarry(selected,amount);Follow();return;}
        for(int i=0;i<Math.Min(amount,4);i++){
            const float height=.024f;
            assets.Piece("miniPack",carried,V(0,i*height,0)).localScale=V(.91f,.65f,.96f);
        }
        assets.Piece(id,carried,V(0,.027f+Math.Min(amount,4)*.024f,0),.46f);
        Follow();
    }
    int checkPage;
    bool compactStock;
    float pagingUntil;
    const float SX=901, SW=355;
    static readonly Rect StockRows=new Rect(SX,186,SW,275);
    int PageCount=>Math.Max(1,((service==Service.Check?packed.Count(v=>v>0):packed.Length)+StockPageSize-1)/StockPageSize);
    int StockPage=>service==Service.Check?checkPage:selected/StockPageSize;
    void FoldStock(){stockIntroDismissed=true;compactStock=!(compactStock||ShowRail);railStock=compactStock;Rebuild();}
    void TurnPage(int dir){
        if(PageCount<2)return;
        int n=(StockPage+PageCount+dir)%PageCount;
        if(service==Service.Check){checkPage=n;Rebuild();}else PickRow(n*StockPageSize,ShowRail);
    }
    void ServiceTab(Service value,string label,int position){
        bool current=service==value;
        var tab=ui.Link(SX+11+position*111,139,110,40,()=>PickMode(value));
        ui.Label(label,0,0,110,38,17,current?Mint:Muted,current,Mid,tab);
        if(current)ui.Round(SX+32+position*111,177,68,3,Mint);
    }
    void PickRowFromPanel(int k,bool check){
        if(check)service=Service.Return;
        // Only an explicit row click returns to the guided action deck.
        // Paging uses PickRow directly and keeps the full list open.
        PickRow(k,Guided&&carrying<0);
    }
    void StockRow(int k,float y,bool check){
        bool here=k==selected&&!check;
        bool ok=!exam&&!check&&need[k]>0&&packed[k]==need[k];
        var key=ui.Tile(SX+11,y,SW-22,41,()=>{
            PickRowFromPanel(k,check);
        },here?SoftGreen:Slate,here?1:.46f,!here);
        ui.Label(Task.items[k].id,12,0,53,40,14,here?Green:Muted,false,TextAnchor.MiddleLeft,key);
        ui.Label(Task.items[k].name,68,0,171,40,16,here?Ink:White,here,TextAnchor.MiddleLeft,key);
        var qty=HideStockTrayHint?packed[k].ToString():exam||check?Tray(Zone(k))+"   "+packed[k]:packed[k]+" / "+Required(k);
        ui.Label(qty,240,0,80,40,15,here?Pine:ok?Mint:Ice,ok||here,TextAnchor.MiddleRight,key);
        if(ok)ui.Icon(Glyph.Check,226,12,17,here?Green:Mint,key);
    }
    void StockPanel(int count,int required){
        if(ShowRail){if(Guided)GuideDeck(count,required);else StockRail(count,required);return;}
        if(compactStock){
            var opener=ui.Tile(1043,86,212,50,FoldStock,Night,.94f);
            ui.Icon(Glyph.Cart,12,11,27,Mint,opener);
            ui.Label("清单    "+cartCount+" 件",50,0,123,50,17,White,false,TextAnchor.MiddleLeft,opener);
            ui.Icon(Glyph.Plus,173,14,22,White,opener);return;
        }
        bool check=service==Service.Check;
        ui.Panel(SX,84,SW,517,Night,.977f);
        ui.Icon(Glyph.Cart,SX+15,99,27,Mint);
        ui.Label(exam?"备物清单":"配齐 "+count+" / "+required+" 组",SX+51,91,148,40,17,White,true);
        ui.Label("车内 "+cartCount+" 件",SX+188,91,108,40,16,Mint,false,TextAnchor.MiddleRight);
        ui.GlyphKey(Glyph.Minus,"收起清单",SX+305,89,FoldStock);
        ui.Box(SX+16,134,SW-32,1,White,.14f);
        ServiceTab(Service.Pick,"拿取",0);ServiceTab(Service.Return,"退回",1);
        ServiceTab(Service.Check,player.vr?"核对":"核对   T",2);
        int first=StockPage*StockPageSize;
        int[] rows=Enumerable.Range(0,packed.Length).Where(j=>!check||packed[j]>0).ToArray();
        string title=check?"点选物品退回":first>=30?"补充架   ·   不计分":RenalSupplies?"体位用品   ·   11 类":role=="C"?"体位用品   ·   模拟":"主货架";
        ui.Label(title,SX+21,183,194,29,14,Muted);
        ui.Label(HideStockTrayHint?"车内数量":exam||check?"分区 / 车内":"车内 / 目标",SX+187,183,144,29,14,Muted,false,TextAnchor.MiddleRight);
        for(int n=first;n<Math.Min(first+StockPageSize,rows.Length);n++)StockRow(rows[n],214+(n-first)*44,check);
        if(PageCount>1){
            ui.GlyphKey(Glyph.Back,"上一页",SX+65,434,()=>TurnPage(-1));
            ui.Label((StockPage+1)+"    /    "+PageCount,SX+116,434,123,44,16,White,false,Mid);
            ui.GlyphKey(Glyph.More,"下一页",SX+246,434,()=>TurnPage(1));
        }
        ui.Box(SX+16,480,SW-32,1,White,.14f);
        BatchTools(check);
        if(!HideStockTrayHint&&(carrying>=0||service!=Service.Pick))TrayKey();
    }
    void BatchTools(bool check){
        if(carrying<0&&!check){
            string caption=service==Service.Return?"取回":"本批";
            ui.Label(caption+"   /   可取 "+Capacity+StockUnit,SX+19,490,162,43,16,Ice);
            ui.GlyphKey(Glyph.Minus,"减少一件",SX+166,489,()=>ChangeBatch(amount-1),Mint);
            batchValue=ui.Label(Capacity==0?"0":amount.ToString(),SX+212,488,68,44,23,White,true,Mid);
            ui.GlyphKey(Glyph.Plus,"增加一件",SX+282,489,()=>ChangeBatch(amount+1),Mint);
            int diff=need[selected]-packed[selected];
            int fill=service==Service.Return?-diff:diff;
            bool recommend=!exam&&need[selected]>0&&fill>1&&fill<=Capacity;
            if(recommend)ui.Button("调至 "+fill+StockUnit,SX+13,542,135,43,()=>ChangeBatch(fill),Ice,16);
            var view=ui.Tile(SX+(recommend?159:13),542,recommend?183:329,43,InspectStock,Mint);
            float center=(recommend?183:329)/2f;
            ui.Icon(Glyph.Eye,center-66,9,25,Ink,view);
            ui.Label(player.vr?"查看实物":"查看实物   I",center-31,0,113,42,17,Ink,true,TextAnchor.MiddleLeft,view);
        }else if(check){
            ui.Label(reviewing?"按住读签器 0.65 秒封车":"到车旁操作读签器清点",SX+13,487,329,47,17,Mint,true,Mid);
            ui.Label("封车后清单与成绩将锁定",SX+13,539,329,43,16,Amber,false,Mid);
        }else{
            ui.Label(StockName+" × "+amount+StockUnit+(scanned?"  已读签":""),SX+13,489,329,43,17,Mint,true,Mid);
            ui.Button("查看标签",SX+13,542,146,43,InspectStock,Green,17);
            ui.Button(undoPending?"继续搬运":"原位放回  "+ReturnKey,SX+169,542,173,43,CancelBatch,White,16);
        }
    }
    void TrayKey(){
        ui.Panel(23,510,Zones*81+22,89,Night);
        ui.Label("车盘分区    /    从左到右",37,513,Zones*81,27,14,Muted);
        for(int k=0;k<Zones;k++){
            ui.Round(36+k*81,541,76,49,tint[k]);
            ui.Label(TrayName(k).Replace("　","\n"),36+k*81,541,76,48,15,White,true,Mid);
        }
    }
    void OpenDetail(){
        player.SetLock(false);page=Page.Detail;
        if(room)room.gameObject.SetActive(false);
        if(stations)stations.gameObject.SetActive(false);
        if(carried)carried.gameObject.SetActive(false);
        zoom=1;ui.Clear();
    }
    void InspectStock(){
        if(!IsStock)return;
        OpenDetail();
        var stage=Node("Inspection platform",player.eye.transform,V(0,-.015f,.95f));specimen=stage;
        assets.Shape(stage,V(0,0,.85f),V(5.5f,3.6f,.017f),0x102D41);
        if(role=="S")InspectPackage(stage);
        else if(RenalSupplies){
            observeScale=RenalFit(selected,.65f,.42f,.56f);
            inspection=RenalProp(stage,selected,default,observeScale);
            inspection.localRotation=Quaternion.Euler(-34,-17,0);
        }
        else{
            observeScale=2.15f;
            inspection=assets.Piece(Task.items[selected].id,stage,default,observeScale);
            inspection.localRotation=Quaternion.Euler(-14,-16,0);
        }
        ui.Panel(27,27,1226,78,Night,.88f);ui.Icon(Glyph.Cube,48,48,38,Mint);
        ui.Label("实物观察      "+Task.items[selected].id+"    "+StockName,99,35,875,59,24,White,true);
        ui.Panel(40,122,315,112,Night,.8f);
        ui.Label((HideStockTrayHint?"":"分区   "+Tray(Zone(selected))+"    ")+"货架 "+ledger.Count(selected,StockLedger.Place.Shelf)+StockUnit,55,132,285,33,19,Mint,true);
        ui.Label(carrying<0?"车内 "+packed[selected]+StockUnit:ledger.Labels(selected,StockLedger.Place.Hand),55,166,282,59,17,Ice);
        DetailControls();
    }
    void InspectTip(int id){
        if(OpenInstrumentTip(id))return;
        OpenDetail();
        specimen=Node("Detail",player.eye.transform,V(0,0,.95f));
        assets.Shape(specimen,V(0,0,.65f),V(4.5f,2.9f,.017f),0x102D41);
        inspection=Node("Wrist",specimen,V(-.108f,0,0));
        assets.Piece("tool"+id,inspection,V(.708f,0,0));
        inspection.localScale=Vector3.one*4.6f;
        inspection.localRotation=Quaternion.Euler(68,0,0);
        ui.Panel(27,27,1226,78,Night,.88f);ui.Icon(Glyph.Cube,48,48,38,Mint);
        ui.Label(exam?"器械末端观察":"末端观察      第 "+id+" 件器械",99,35,875,59,24,White,true);
        DetailControls();
    }
    Quaternion detailStart;
    Vector3 detailOrigin,detailSize;
    bool rotating,panning;
    UnityEngine.UI.Text zoomLabel;
    void ResetView(){
        inspection.localRotation=detailStart;inspection.localPosition=detailOrigin;
        rotating=panning=false;SetZoom(1);
    }
    void SetZoom(float scale){
        float next=Mathf.Clamp(scale,.45f,Task?.kind=="identify"?1.75f:2.2f);
        if(next==zoom&&zoomLabel&&zoomLabel.text!="")return;
        zoom=next;inspection.localScale=detailSize*zoom;
        if(zoomLabel)zoomLabel.text=Mathf.RoundToInt(100*zoom)+"%";
    }
    void DetailControls(){
        detailStart=inspection.localRotation;detailOrigin=inspection.localPosition;
        detailSize=inspection.localScale;rotating=panning=false;
        ui.Button(player.vr?"返回   B":"返回   Esc",1035,41,192,48,ExitDetail,Green,19);
        ui.Panel(236,603,808,60,Night,.89f);
        ui.Label(player.vr?"左摇杆旋转     右摇杆缩放     B 返回":"左键旋转    右键平移    滚轮缩放    R 复位",252,604,368,57,16,Ice,false,Mid);
        ui.GlyphKey(Glyph.Minus,"缩小",639,611,()=>SetZoom(zoom-.15f),Mint);
        zoomLabel=ui.Label("",687,607,93,51,18,White,true,Mid);
        ui.GlyphKey(Glyph.Plus,"放大",783,611,()=>SetZoom(zoom+.15f),Mint);
        var reset=ui.Link(853,611,171,43,ResetView);
        ui.Icon(Glyph.Restart,16,10,22,Mint,reset);
        ui.Label("恢复视角",48,0,117,43,17,White,false,TextAnchor.MiddleLeft,reset);
        SetZoom(1);ui.CursorMark();
    }
    void DetailInput(bool over){
        if(ScopeTableInput(over))return;
        if(player.back||(!player.vr&&LabInput.GetKeyDown(KeyCode.I))){ExitDetail();return;}
        if(player.vr){
            bool tip=Task?.kind=="identify";
            var axis=player.inspectAxis;
            float spin=Mathf.Clamp(player.move.x+axis.x,-1,1);
            var turn=tip?V(spin-player.move.y,0,0):V(-player.move.y,spin,0);
            inspection.Rotate(turn*(114f*Delta),Space.Self);
            SetZoom(zoom+axis.y*Delta);return;
        }
        if(LabInput.GetKeyDown(KeyCode.R)){ResetView();return;}
        if(LabInput.GetMouseButtonDown(0))rotating=!over;
        if(LabInput.GetMouseButtonDown(1))panning=!over;
        if(!LabInput.GetMouseButton(0))rotating=false;
        if(!LabInput.GetMouseButton(1))panning=false;
        float mx=LabInput.GetAxisRaw("Mouse X"),my=LabInput.GetAxisRaw("Mouse Y");
        if(rotating)inspection.localRotation=Quaternion.Euler(-my*2.7f,mx*2.7f,0)*inspection.localRotation;
        if(panning){
            var delta=inspection.localPosition-detailOrigin+V(mx,my,0)*(12f/Mathf.Max(1,Screen.height));
            inspection.localPosition=detailOrigin+V(Mathf.Clamp(delta.x,-.67f,.67f),Mathf.Clamp(delta.y,-.31f,.31f),0);
        }
        if(!over)SetZoom(zoom+LabInput.mouseScrollDelta.y*.12f);
    }
    void ExitDetail(){
        ClearNode(ref specimen);
        if(room)room.gameObject.SetActive(true);
        Resume();
    }
}

