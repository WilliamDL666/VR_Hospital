using System;
using System.Linq;
using UnityEngine;
using static LabAssets;
using static PanelUI;

public sealed partial class NursingLab {
    bool caseReceived, bagTransferred;
    int[] sealedCounts;
    string[][] sealedIds;
    int receiptRow,receiptOffset;
    bool AtBrief=>prep>=8&&role=="S"&&only==""&&!caseReceived;
    bool AtDoor=>only==""&&Task?.m=="S03"&&!bagTransferred&&sealedCounts!=null;
    bool AtBed=>Task?.kind=="cart"&&role=="C"&&ledger!=null&&ledger.Locked;
    int SealedCount=>sealedCounts.Sum();
    void CaseReset(){
        caseReceived=bagTransferred=false;
        sealedCounts=null;sealedIds=null;receiptRow=receiptOffset=0;
    }
    void FreezeLoad(){
        sealedCounts=(int[])packed.Clone();
        sealedIds=Enumerable.Range(0,packed.Length).Select(i=>ledger.Serials(i)).ToArray();
        receiptRow=Array.FindIndex(sealedCounts,q=>q>0);receiptOffset=0;
    }
    void Dispatch(){
        if(AtBrief){
            objective=Renal?"到备物推车左侧，向带教护士领取肾部分切除任务单":"到备物推车左侧，向带教护士领取四臂模拟任务单";
            var p=V(-.113f,1.147f,-1.28f);
            Block(p+V(0,-.645f,.032f),V(.043f,1.25f,.048f),Alloy);
            Block(p+V(0,-1.213f,.032f),V(.344f,.043f,.316f),MetalShade);
            Block(p,V(.268f,.355f,.026f),Ink);
            Block(p-V(0,0,.017f),V(.242f,.319f,.012f),White);
            Block(p+V(0,.126f,-.026f),V(.198f,.03f,.007f),Green);
            TagPlate(Renal?"肾部分切除任务单":"四臂任务单",p+V(0,.126f,-.033f),.021f);
            for(int j=0;j<4;j++)Block(p+V(0,.062f-j*.046f,-.025f),V(.184f,.008f,.007f),0x71A3AD);
            Add(Renal?"领取肾部分切除任务单":"领取四臂任务单",p,()=>{
                caseReceived=true;Rebuild();Pop("任务已领取，完成备物和器械识别后交接");
            },true,.254f,1.69f,.3f);
        }else if(AtDoor){
            var pos=V(.26f,1.091f,.23f);
            var exit=V(-.03f,1.3f,3.346f);
            var msg="封车交接    "+SealedCount+" 件    ";
            if(carrying<0){
                objective=msg+"回备物车取封签，核对后送至手术室门口";
                Add("取封签",pos,()=>{carrying=0;Rebuild();},true,.35f,1.8f);
            }else{
                objective=msg+"将封签交给门口接收台，按住确认";
                HoldModel("miniPack",.68f);ReturnTo("放回封签",pos,null,.29f);
                Add("交接并进入手术室",exit,()=>{
                    LogStep("手术室签收 "+SealedCount+" 件");
                    carrying=-1;bagTransferred=true;Sound(3);Rebuild();
                },true,.37f,1.72f,.52f);
            }
            Block(exit,V(.368f,.273f,.051f),Ink);
            Block(exit-V(0,0,.036f),V(.321f,.202f,.022f),Mint);
            for(int j=0;j<3;j++)Block(exit+V(-.012f,.046f*(j-1),-.049f),V(.21f,.011f,.005f),Green);
        }else if(AtBed)DeliverBedside();
        ui.CursorMark();
    }
    // Destinations are simulation handover slots. They do not prescribe placement on the patient.
    void DeliverBedside(){
        if(RenalSupplies){RenalBedside();return;}
        int n=receiptRow;
        string id=sealedIds[n][receiptOffset];
        var expected=Task.items[n];
        objective="模拟交接    "+expected.name+"    "+(receiptOffset+1)+" / "+sealedCounts[n]+
            (carrying<0?"    从车上取 "+expected.id:"    放到床边 "+expected.id+" 号托盘");
        for(int i=0;i<4;i++){
            int k=i;
            var src=Trolley+V((i-1.5f)*.238f,.032f,.2f);
            var dst=V(1.183f,1.08f,-.86f+i*.369f);
            Block(src-V(0,.127f,0),V(.231f,.045f,.277f),Ports[i]);
            Block(dst-V(0,.54f,0),V(.062f,1.02f,.062f),Alloy);
            Block(dst-V(0,1.057f,0),V(.28f,.046f,.28f),MetalShade);
            Block(src-V(0,.071f,.136f),V(.226f,.081f,.021f),Ink);
            TagPlate(Task.items[i].id,src-V(0,.071f,.15f),.04f);
            Block(dst-V(0,.078f,.161f),V(.283f,.066f,.02f),Ink);
            TagPlate(Task.items[i].id,dst-V(0,.078f,.175f),.041f);
            Block(dst-V(0,.067f,0),V(.3f,.028f,.33f),Ports[i]);
            int done=i<n?sealedCounts[i]:i==n?receiptOffset:0;
            int remain=sealedCounts[i]-done-(carrying==i?1:0);
            for(int z=0;z<Math.Min(3,done);z++)Piece(Task.items[i].id,dst+V(0,z*.055f,0),.5f);
            for(int z=0;z<Math.Min(3,remain);z++)Piece(Task.items[i].id,src+V(0,-.056f+z*.055f,0),.42f);
            if(carrying<0&&remain>0)Add("车上 "+Task.items[k].id+" "+Task.items[k].name,src,()=>{
                if(k!=n){StockMismatch("交接顺序不符，请按封车清单操作");return;}
                carrying=k;LogStep("取出 "+id);Rebuild();
            },i==n,.109f,1.75f);
            if(carrying>=0){
                Add("接收盘 "+Task.items[k].id,dst,()=>{
                    if(k!=n){StockMismatch("托盘编号与 "+id+" 不符");return;}
                    LogStep("接收盘签收 "+id);carrying=-1;receiptOffset++;
                    if(receiptOffset>=sealedCounts[n]){
                        receiptOffset=0;do{receiptRow++;}while(receiptRow<sealedCounts.Length&&sealedCounts[receiptRow]==0);
                    }
                    if(receiptRow==sealedCounts.Length){ResetStock();Finish();}
                    else Rebuild();
                },i==n,.155f,1.63f,.25f);
                if(carrying==i)ReturnTo("放回 "+expected.id,src,null,.125f);
            }
        }
        if(carrying>=0)HoldModel(expected.id,.55f);
    }
    void LogSupply(int row,int offset){
        if(only!=""||sealedIds==null||row>=sealedIds.Length)return;
        string code=offset<sealedIds[row].Length?sealedIds[row][offset]:
            "模拟补件 M"+(row+1).ToString("000")+"，已锁定备物成绩";
        LogStep("领用 "+code);
    }
}
