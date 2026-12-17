using UnityEngine;
using System;
using System.Linq;
using static LabAssets;

// Face points towards local -Z. Shelf coordinates and dimensions match parcels.mjs.
// The parcel is never opened on the rack, in hand, on the trolley or in inspection.
public sealed partial class NursingLab {
    struct Packet {
        public readonly string id,label;
        public readonly int w,h,d;
        public Packet(string id,string label,int w,int h,int d){
            this.id=id;this.label=label;this.w=w;this.h=h;this.d=d;
        }
        public string Size=>w+" × "+h+" × "+d+" mm";
    }
    static readonly Packet[] packets={
        new Packet("M001", "纱布", 200,180,10),
        new Packet("M002", "纱条", 180,130,14),
        new Packet("M003", "电刀笔", 300,100,10),
        new Packet("M004", "11号刀片", 100,30,4),
        new Packet("M005", "20号刀片", 100,30,4),
        new Packet("M006", "16号尿管", 330,65,13),
        new Packet("M007", "20号尿管", 330,65,13),
        new Packet("M008", "尿袋", 300,180,10),
        new Packet("M009", "0号丝线", 100,50,4),
        new Packet("M010", "2-0丝线", 100,50,4),
        new Packet("M011", "吸引器管", 200,200,10),
        new Packet("M012", "50 mL 注射器", 220,72,34),
        new Packet("M013", "无菌保温杯", 170,140,95),
        new Packet("M014", "机械臂无菌保护套", 320,180,38),
        new Packet("M015", "中心立柱", 320,200,44),
        new Packet("M016", "穿刺帽", 130,80,32),
        new Packet("M017", "尖端保护器", 130,65,13),
        new Packet("M018", "达芬奇穿刺器", 290,120,42),
        new Packet("M019", "腹部手术包", 600,400,150),
        new Packet("M020", "达芬奇泌尿科器械", 600,210,40),
        new Packet("M021", "达芬奇机器人30°内窥镜", 600,390,100),
        new Packet("M022", "腔镜吸引器", 480,140,48),
        new Packet("M023", "中号施夹钳", 480,170,48),
        new Packet("M024", "中号结扎夹", 100,80,30),
        new Packet("M025", "大号施夹钳", 500,170,54),
        new Packet("M026", "大号结扎夹", 100,80,30),
        new Packet("M027", "无菌手套", 300,180,10),
        new Packet("M028", "腔镜敷贴", 230,150,6),
        new Packet("M029", "中号敷贴", 130,85,5),
        new Packet("M030", "手术薄膜", 280,240,18),
        new Packet("M031", "辅助器械-2", 600,210,40),
        new Packet("M032", "一次性手术衣", 400,300,100),
        new Packet("M033", "吸引引流管（长袋）", 300,50,10),
        new Packet("M034", "缝合针 13×24", 100,50,8),
        new Packet("M035", "缝合针 10×28", 100,50,8),
        new Packet("M036", "腔镜等离子单件", 150,70,10),
        new Packet("M037", "一次性撬卡", 300,150,40),
        new Packet("M038", "2-0 倒刺缝线", 100,50,3),
        new Packet("M039", "3-0 美外可吸收缝线", 100,100,3),
        new Packet("M040", "穿刺器外鞘（四件套）", 380,190,52)
    };
    static string Package(int i)=>"st9"+packets[i].id;
    readonly Transform[] shelfFront=new Transform[packets.Length];
    float observeScale;
    static Vector3 SlotCenter(int i){
        if(i>=30)return V(-4.5f,.385f+(4-(i-30)/2)*.405f,-.95f+(i%2-.5f)*.65f);
        return V(-2.41f+(i%6-2.5f)*.65f,.385f+(4-i/6)*.405f,1.86f);
    }
    static Vector3 TowardAisle(int i)=>i>=30?Vector3.right:Vector3.back;
    Material supplySteel;
    void FinishShelves(Transform obj){
        if(!supplySteel){
            var shader=Resources.Load<Shader>("StockMetal9");
            if(!shader||!shader.isSupported)return;
            supplySteel=new Material(shader);
        }
        // The first st9Room and st9Cart batch holds only the bare geometry.
        // Keep the original printed label and clear film materials untouched.
        obj.GetChild(0).GetComponent<MeshRenderer>().sharedMaterial=supplySteel;
    }
    void FitSterileShelves(){
        var task=assets.course.questions.First(q=>q.id=="S01-01");
        // Same ledger as the core 30 rows. Additional sealed supplies do not have graded counts.
        if(task.items.Length==30){
            task.items=task.items.Concat(packets.Skip(30).Select(p=>new Item{
                id=p.id,name=p.label,qty=0,unit="包"
            })).ToArray();
        }
        var legacy=room.Find("stock");if(legacy)legacy.gameObject.SetActive(false);
        FinishShelves(assets.Piece("st9Room",room));
        FinishShelves(assets.Piece("st9Cart",room,V(.26f,0,.28f)));
        for(int i=0;i<packets.Length;i++){
            var obj=shelfFront[i]=assets.Piece(Package(i),room,SlotCenter(i)+TowardAisle(i)*.094f);
            obj.localRotation=Quaternion.Euler(packets[i].h>=300?65:23,i>=30?-90:0,0);
            obj.gameObject.SetActive(sealedCounts==null||i>=sealedCounts.Length||sealedCounts[i]<Limit);
        }
    }
    void RefreshPackets(){
        if(role!="S")return;
        for(int i=0;i<packets.Length;i++){
            var front=shelfFront[i];if(!front)continue;
            bool active=i==selected&&!exam&&service!=Service.Check;
            front.gameObject.SetActive(ledger.Count(i,StockLedger.Place.Shelf)>0);
            var shift=packets[i].h<300?.038f:.006f;
            front.localPosition=SlotCenter(i)+TowardAisle(i)*(.094f+(active?shift:0));
            if(active){
                var strip=Block(SlotCenter(i)+TowardAisle(i)*.352f-Vector3.up*.218f,
                    V(.596f,.007f,.007f),0x26EDC5);
                if(i>=30)strip.localRotation=Quaternion.Euler(0,-90,0);
            }
        }
    }
    // Trolley and carry views use compact stacks. The ledger and readout retain the exact count.
    void PackedZone(int zone,Vector3 spot,int last){
        if(last<0)return;
        var rows=Enumerable.Range(0,packed.Length).Where(j=>Zone(j)==zone&&packed[j]>0).ToList();
        int top=Zone(selected)==zone&&packed[selected]>0?selected:last;
        rows.Remove(top);rows.Add(top);
        float height=0;
        foreach(int i in rows){
            var sz=packets[i];
            float display=Mathf.Min(1.34f,254f/sz.w,258f/sz.h);
            height+=Mathf.Min(4,packed[i])*(sz.d*.001f*display+.003f);
        }
        float compress=Mathf.Min(1,.267f/height);
        float y=-.117f;
        foreach(int i in rows){
            var sz=packets[i];
            float display=Mathf.Min(1.34f,254f/sz.w,258f/sz.h);
            float delta=(sz.d*.001f*display+.003f)*compress;
            int count=Math.Min(4,packed[i]);
            for(int j=0;j<count;j++){
                var pos=spot+V((j-.5f*(count-1))*.005f,y+.5f*delta,-.028f);
                var sealedItem=Piece(Package(i),pos,display);
                sealedItem.localScale=V(display,display,compress*display);
                sealedItem.localRotation=Quaternion.Euler(90,(i%3-1)*2,0);
                y+=delta;
            }
        }
    }
    void HoldPackets(){
        int displayCount=Mathf.Min(amount,4);
        var sz=packets[selected];
        float scale=Mathf.Min(310f/sz.w,218f/sz.h,2.0f,115f/(displayCount*sz.d));
        float dz=sz.d*.001f*scale+.002f;
        var stack=Node("Sealed batch",carried);
        stack.localRotation=Quaternion.Euler(67,0,0);
        for(int i=0;i<displayCount;i++){
            var pos=V((i-.5f*(displayCount-1))*.008f,i*.002f,-dz*i);
            assets.Piece(Package(selected),stack,pos,scale).localRotation=Quaternion.Euler(0,0,i*1.5f);
        }
    }
    void InspectPackage(Transform stage){
        var sz=packets[selected];
        observeScale=Mathf.Min(963f/sz.w,472f/sz.h,308f/sz.d);
        inspection=assets.Piece(Package(selected),stage,default,observeScale);
        inspection.localRotation=Quaternion.Euler(7,-11,0);
        ui.Round(411,562,458,36,0x16303F,.94f);
        ui.Label("封装参考尺寸   "+sz.Size,411,562,458,36,18,PanelUI.White,true,PanelUI.Mid);
    }
}


