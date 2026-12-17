using System;
using UnityEngine;
using static LabAssets;
using static PanelUI;

// The renal case uses the normal stock controls and serial ledger. After sealing, each
// serial goes to a matching staging pocket before the positioning sequence can begin.
public sealed partial class NursingLab {
    bool RenalSupplies=>Renal&&role=="C"&&Task?.kind=="cart";
    static readonly Vector3 RenalCartOrigin=V(-.35f,0,-2.4f);
    static readonly Vector3 RenalReceiveOrigin=V(1.53f,0,-.56f);
    static Vector3 RenalBin(int i)=>V(-2.51f+(i%4-1.5f)*.513f,1.488f-.398f*(i/4),-2.07f);

    // Display sizes are derived from each prop's bounds, keeping proportions intact
    // in the rack, in the hand, in the detail viewer, and during serial handover.
    float RenalFit(int id,float x,float y,float z){
        var size=RenalGeometry(id).bounds.size;
        return Mathf.Min(x/size.x,Mathf.Min(y/size.y,z/size.z));
    }
    void RenalStack(int id,int count,Vector3 basePoint,float x,float y,float z){
        if(count<1)return;
        int layers=Math.Min(2,count);
        float s=RenalFit(id,x,y/layers,z);
        float h=s*RenalGeometry(id).bounds.size.y;
        for(int j=0;j<layers;j++){
            var obj=RenalProp(stations,id,basePoint+V(0,h*(j+.5f),0),s);
            if(j==1)obj.localRotation=Quaternion.Euler(0,-4,0);
        }
        // More than two units is overstock in this case. Keep oversized lots
        // identifiable even when their physical display is bundled.
        if(count>layers){
            var plate=basePoint+V(0,.033f,-z*.5f-.007f);
            Block(plate,V(.067f,.044f,.004f),Night);
            SurfaceLabel(stations,plate-Vector3.forward*.003f,"×"+count,.063f,.034f,Amber);
        }
    }
    void RenalCarry(int id,int count){
        int layers=Math.Min(2,count);
        float s=RenalFit(id,.233f,.119f/layers,.181f);
        var size=RenalGeometry(id).bounds.size*s;
        for(int j=0;j<layers;j++)
            RenalProp(carried,id,V(0,(j-(layers-1)*.5f)*size.y,0),s);
        var tag=V(0,0,-.008f-size.z*.5f);
        assets.Shape(carried,tag,V(.09f,.028f,.003f),Night);
        string label=AtBed?sealedIds[id][receiptOffset]:Task.items[id].id+" × "+count;
        SurfaceLabel(carried,tag-V(0,0,.002f),label,.081f,.019f,Mint);
    }
    void RenalLoad(int zone,Vector3 spot){
        for(int j=0;j<4;j++){
            int i=zone*4+j;
            if(i>=packed.Length)break;
            var pos=spot+V((j%2-.5f)*.14f,-.087f,-.109f+.145f*(j/2));
            RenalStack(i,packed[i],pos,.128f,.125f,.129f);
        }
    }
    void RenalRack(){
        // Cabinet face and selected labels share the same coordinates as Bin().
        var center=V(-2.51f,0,-1.88f);
        RenalFixture("Positioning supplies",center,11);
        SurfaceLabel(stations,center+V(0,1.825f,-.253f),"肾部分切除术   /   体位用品",1.38f,.077f,White);
        for(int i=0;i<Task.items.Length;i++){
            var item=Task.items[i];
            int stock=ledger.Count(i,StockLedger.Place.Shelf);
            var p=RenalBin(i);
            if(stock>0){
                float s=RenalFit(i,.419f,.25f,.351f);
                float y=s*RenalGeometry(i).bounds.size.y*.5f;
                RenalProp(stations,i,p+V(0,y-.125f,.156f),s);
            }
            bool active=!exam&&selected==i&&service!=Service.Check;
            var tag=p+V(0,-.158f,-.069f);
            Block(tag,V(.492f,.085f,.015f),active?Mint:Ice);
            Block(tag+V(-.178f,0,-.009f),V(.129f,.081f,.006f),tint[i/4]);
            SurfaceLabel(stations,tag+V(-.178f,0,-.013f),item.id,.114f,.048f,White);
            SurfaceLabel(stations,tag+V(.058f,0,-.009f),stock==0?"已取空":item.name,.325f,.054f,Ink);
        }
        var blank=RenalBin(11)+V(0,-.158f,-.069f);
        Block(blank,V(.492f,.085f,.015f),Slate);
        SurfaceLabel(stations,blank+V(0,0,-.009f),"备用空位",.331f,.044f,Muted);
    }
    // Also used by the following positioning module to move the same trolley.
    void RenalCart(Vector3 center)=>RenalFixture("Positioning trolley",center,12);

    static Vector3 RenalPocket(Vector3 origin,int i)=>
        origin+V((i%4-1.5f)*.25f,1.547f-.245f*(i/4),-.108f);
    void RenalStand(Vector3 origin,bool source,int accepted){
        RenalFixture(source?"Sealed pockets":"Receiving rack",origin,source?13:14);
        string caption=source?"封车清单    /    待交接 "+cartCount+" 件":"床旁接收    /    已签收 "+accepted+" 件";
        SurfaceLabel(stations,origin+V(0,1.73f,-.168f),caption,.921f,.054f,White);
        for(int i=0;i<sealedCounts.Length;i++){
            int units=ledger.Count(i,source?StockLedger.Place.Cart:StockLedger.Place.Bedside);
            bool active=i==receiptRow&&source==(carrying<0);
            var pos=RenalPocket(origin,i);
            var basePoint=pos+V(0,-.091f,.10f);
            RenalStack(i,units,basePoint,.213f,.153f,.194f);
            var tab=pos+V(0,-.10f,-.058f);
            Block(tab,V(.242f,.054f,.007f),active&&!exam?Green:tint[i/4]);
            SurfaceLabel(stations,tab+V(0,0,-.005f),Task.items[i].id+"   × "+units,.222f,.038f,White);
        }
    }
    bool MoveSealedUnit(int row,string serial,StockLedger.Place destination){
        if(!ledger.Transfer(row,serial,destination)){
            StockMismatch("封签不符，未移交。请核对 "+serial);return false;
        }
        CountPhysical();
        carrying=destination==StockLedger.Place.Hand?row:-1;
        return true;
    }
    void RenalBedside(){
        int n=receiptRow;
        string serial=sealedIds[n][receiptOffset];
        var expected=Task.items[n];
        int accepted=SealedCount-cartCount-ledger.InHand;
        objective="交接 "+(accepted+1)+" / "+SealedCount+"   "+expected.name+"   "+
            serial+(carrying<0?"   从封车栏取出":"   放入床旁 "+expected.id+" 接收栏");
        RenalRack();
        RenalCart(RenalCartOrigin);
        RenalStand(RenalCartOrigin,true,accepted);
        RenalStand(RenalReceiveOrigin,false,accepted);
        for(int i=0;i<sealedCounts.Length;i++){
            int k=i;
            var src=RenalPocket(RenalCartOrigin,k);
            if(carrying<0){
                if(packed[k]>0)Add("车上 "+Task.items[k].id+" "+Task.items[k].name,src,()=>{
                    if(k!=n){StockMismatch("交接顺序不符，请按封车清单操作");return;}
                    if(!MoveSealedUnit(k,serial,StockLedger.Place.Hand))return;
                    LogStep("取出 "+serial);Rebuild();
                },k==n,.112f,1.75f);
                continue;
            }
            Add("接收盘 "+Task.items[k].id,RenalPocket(RenalReceiveOrigin,k),()=>{
                if(k!=n||carrying!=k){StockMismatch("托盘编号与 "+serial+" 不符");return;}
                if(!MoveSealedUnit(k,serial,StockLedger.Place.Bedside))return;
                LogStep("接收盘签收 "+serial);
                if(++receiptOffset==sealedCounts[k]){receiptRow++;receiptOffset=0;}
                if(receiptRow==sealedCounts.Length){
                    LogStep("体位用品交接完成   "+sealedCounts.Length+" 类 "+SealedCount+" 件");Finish();
                }else Rebuild();
            },k==n,.112f,1.7f,.25f);
            if(carrying==k){
                Add("放回 "+expected.id,src,()=>{
                    if(!MoveSealedUnit(k,serial,StockLedger.Place.Cart))return;
                    LogStep("退回封车栏 "+serial);Rebuild();Pop("已放回原位 "+serial);
                },false,.112f,1.75f);
                returnPoint=targets[targets.Count-1];
            }
        }
        if(carrying>=0){
            carried=Node("Sealed "+serial,transform);
            RenalCarry(carrying,1);Follow();
        }
    }
}

