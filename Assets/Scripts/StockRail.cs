using UnityEngine;
using static PanelUI;
using static LabAssets;

// The illustrated browser is a view on the same SKU ledger. It never adds to the cart.
// Each cropped icon is an orthographic Blender render of its actual in-game mesh.
public sealed partial class NursingLab {
    bool railStock,stockIntroDismissed;
    // Guided training keeps its deck through picking, returning and the final check.
    bool ShowRail=>role=="S"&&IsStock&&railStock&&(service==Service.Pick||Guided);
    RectTransform instructorNote,readerNote;
    Vector3 stockEntryEye,stockEntryForward;
    void StockHintLayout(bool visible){
        if(!ShowRail)return;
        float lift=Guided?-16:0;
        actionStrip.rectTransform.anchoredPosition=new Vector2(383,(visible?-498:-547)+lift);
        legendStrip.rectTransform.anchoredPosition=new Vector2(181,-550+lift);
        subnote.rectTransform.anchoredPosition=new Vector2(191,-550+lift);
    }
    void UpdateStockIntro(){
        if(!instructorNote||!ShowRail)return;
        var eye=player.eye.transform;
        bool near=Dist(eye.position,stockEntryEye)<.27f&&Vector3.Dot(eye.forward,stockEntryForward)>.988f;
        if(!near||stockIntroDismissed||player.go||player.secondary||legend||(player.down&&Time.unscaledTime-phaseStart>.12f)||Time.unscaledTime-phaseStart>10f){
            stockIntroDismissed=true;
            actionStrip.gameObject.SetActive(true);
            taskRibbon.gameObject.SetActive(true);
            focusRing.gameObject.SetActive(Hint!=null);
            if(centreAim)centreAim.gameObject.SetActive(true);
            instructorNote.gameObject.SetActive(false);
            if(readerNote)readerNote.gameObject.SetActive(false);
            instructorNote=readerNote=null;
        }else if(readerNote){
            // The end of the leader stays on the right handle as FOV/aspect changes.
            ui.SetTextPos(readerNote,V(.799f,1.074f,.261f));
            readerNote.anchoredPosition+=new Vector2(126.5f,58.5f);
            AlignStockGuide();
        }
    }
    readonly RectTransform[] cartCorner=new RectTransform[4];
    void AlignStockGuide(){
        if(!instructorNote)return;
        var left=9999f;var right=-9999f;var bottom=-9999f;var top=9999f;
        for(int i=0;i<8;i++){
            var v=ui.ProjectGuide(V((i&1)==0?-.35f:.87f,(i&2)==0?.003f:1.095f,(i&4)==0?-.021f:.581f));
            left=Mathf.Min(left,v.x);right=Mathf.Max(right,v.x);
            top=Mathf.Min(top,v.y);bottom=Mathf.Max(bottom,v.y);
        }
        for(int j=0;j<4;j++)
            cartCorner[j].anchoredPosition=new Vector2((j%2==0?left-6:right+6)-342,123-(j<2?top-6:Mathf.Min(590,bottom+6)));
    }
    void StockIntro(){
        instructorNote=readerNote=null;
        if(exam||player.vr||stockIntroDismissed||selected!=0||carrying>=0||cartCount!=0)return;
        var eye=player.eye.transform;
        if(Dist(eye.position,V(.69f,0,-2.51f))>.43f)return;
        stockEntryEye=eye.position;stockEntryForward=eye.forward;
        actionStrip.gameObject.SetActive(false);
        taskRibbon.gameObject.SetActive(false);
        if(centreAim)centreAim.gameObject.SetActive(false);
        var b=ui.Round(342,123,354,78,0x65E4D5,.97f,null,15).rectTransform;
        instructorNote=b;
        ui.Round(-6,-5,366,88,Mint,.08f,b,19);
        var tail=ui.Box(24,61,23,23,0x65E4D5,1,b).rectTransform;
        tail.localEulerAngles=new Vector3(0,0,-45);
        ui.Box(24,64,20,20,0x214A56,1,b).rectTransform.localEulerAngles=tail.localEulerAngles;
        ui.Round(1.5f,1.5f,351,75,0x153644,.89f,b,14);
        // Four soft corner marks. Dismiss together with the introductory note.
        for(int j=0;j<4;j++){
            float x=0, y=0;
            var parent=cartCorner[j]=ui.Box(0,0,1,1,White,0,b).rectTransform;
            float hx=j%2==0?x:x-25, vy=j<2?y:y-25;
            for(int t=2;t>=0;t--){
                float d=t*2.15f;float a=t==0?.96f:t==1?.19f:.09f;
                ui.Round(hx-d,y-d,27+d*2,2+d*2,0x69F3E8,a,parent,2+d);
                ui.Round(x-d,vy-d,2+d*2,27+d*2,0x69F3E8,a,parent,2+d);
            }
        }
        ui.Label(Renal?"今天的术式是肾部分切除术。":"今天的术式是前列腺癌根治术。",20,6,318,32,19,Ice,true,TextAnchor.MiddleLeft,b);
        ui.Label(Guided?"点下方按钮取物，再点一次送到推车。":"按清单取物，读签后放入推车。",20,37,318,31,17,White,false,TextAnchor.MiddleLeft,b);
        readerNote=ui.Round(876,274,123,37,0x21535C,.91f).rectTransform;
        ui.Label("备物推车",0,0,123,37,17,White,true,Mid,readerNote);
        ui.Round(-53,18,53,2,Mint,.98f,readerNote);
        ui.Round(-55,18,2,57,Mint,.98f,readerNote);
        ui.Round(-58,71,8,8,Mint,1,readerNote);
        UpdateStockIntro();
    }
    void StockRail(int complete,int required){
        compactStock=true;
        StockIntro();
        const int glass=0x203847;
        var list=ui.Tile(1043,86,212,50,FoldStock,glass,.89f);
        ui.Icon(Glyph.List,14,11,27,Mint,list);
        ui.Label("详细清单   "+(exam?cartCount+" 件":complete+" / "+required),46,0,140,49,17,White,true,Mid,list);
        ui.Icon(Glyph.Plus,180,15,19,White,list);
        ui.Panel(19,602,1242,106,0x172E3C,.89f);
        int start=StockPage*StockPageSize;
        void Jump(int delta){
            int next=(StockPage+PageCount+delta)%PageCount;
            PickRow(next*StockPageSize,true);
        }
        ui.GlyphKey(Glyph.Back,"上一组",23,625,()=>Jump(-1),Mint);
        ui.Label((StockPage+1)+"/"+PageCount,21,667,48,26,14,Ice,false,Mid);
        for(int i=0;i<StockPageSize;i++){
            int k=start+i;if(k>=packed.Length)break;
            float x=73+i*158;
            bool active=k==selected;
            bool correct=!exam&&need[k]>0&&packed[k]==need[k];
            ui.Round(x-2,611,154,88,active?0x38D3C2:0x81909B,active?.97f:.63f);
            var slot=ui.Tile(x,613,150,84,()=>PickRow(k,true),active?0x195D5F:0x41535E,1,true);
            ui.StockThumbnail(k,21,-4,108,62,slot);
            if(correct){
                ui.Round(120,6,22,22,0x0BAF98,1,slot);
                ui.Icon(Glyph.Check,123,9,16,White,slot);
            }else if(packed[k]>0)ui.Label("×"+packed[k],103,4,41,22,15,Mint,true,Mid,slot);
            ui.Label(Task.items[k].name,4,53,142,27,16,White,active,Mid,slot);
        }
        ui.GlyphKey(Glyph.More,"下一组",859,634,()=>Jump(1),Mint);
        ui.Box(903,620,1,71,White,.27f);
        if(carrying<0){
            ui.Label("本批数量",915,611,157,29,15,Muted,false,Mid);
            ui.GlyphKey(Glyph.Minus,"减少",914,641,()=>ChangeBatch(amount-1),Mint);
            ui.GlyphKey(Glyph.Plus,"增加",1023,641,()=>ChangeBatch(amount+1),Mint);
            batchValue=ui.Label(Capacity==0?"0":amount.ToString(),954,640,71,44,22,White,true,Mid);
            var inspect=ui.Tile(1075,614,171,36,InspectStock,0x486472,1,true);
            ui.Icon(Glyph.Eye,17,7,22,White,inspect);
            ui.Label(player.vr?"查看实物":"查看实物   I",43,0,119,35,16,White,true,Mid,inspect);
            ui.Round(1074,656,173,41,0x70E8D8,.98f);
            var check=ui.Tile(1075,657,171,39,()=>PickMode(Service.Check),0x05AE99,.98f);
            ui.Label("核对推车   "+cartCount+" 件",4,0,142,39,16,White,true,Mid,check);
            ui.Icon(Glyph.More,142,10,19,White,check);
        }else{
            string place=HideStockTrayHint?"放入推车":"放入 "+Tray(Zone(selected));
            ui.Label(undoPending?"归回原位":scanned?place:"请先读签",916,614,145,37,17,Mint,true,Mid);
            ui.Label("手中 "+amount+StockUnit,916,654,145,37,16,White,false,Mid);
            var inspect=ui.Tile(1075,614,171,36,InspectStock,0x486472,1,true);
            ui.Label("查看标签",0,0,171,35,16,White,true,Mid,inspect);
            var cancel=ui.Tile(1075,657,171,39,CancelBatch,0x136F6A,.98f);
            ui.Label(undoPending?"继续搬运":"原位放回   "+ReturnKey,0,0,171,39,16,White,true,Mid,cancel);
        }
    }
}
public sealed partial class PanelUI {
    public Vector2 ProjectGuide(Vector3 world){
        var q=player.eye.transform.InverseTransformPoint(world);
        var k=canvas.localPosition.z/(Mathf.Max(.02f,q.z)*canvas.localScale.x);
        return new Vector2(640+q.x*k,360-q.y*k);
    }
    Texture2D stockIcons;
    public void StockThumbnail(int i,float x,float y,float w,float h,Transform owner){
        if(!stockIcons)stockIcons=Resources.Load<Texture2D>("StockIcons9");
        if(!stockIcons)return;
        var icon=RectNode(owner,"封装实模 "+(i+1),x,y,w,h).gameObject.AddComponent<UnityEngine.UI.RawImage>();
        icon.texture=stockIcons;icon.material=overlay;icon.raycastTarget=false;
        icon.uvRect=new Rect((i%5)*.2f,(7-i/5)*.125f,.2f,.125f);
    }
}

