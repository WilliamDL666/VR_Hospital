using UnityEngine;
using static LabAssets;
using static PanelUI;

public sealed partial class NursingLab {
    // Unit numbers on the sterile tray are independent of arm numbers.
    // The field is an illustrative game surface, not measured anatomy.
    bool PortPhase=>Task?.kind=="assembly"&&step>=Task.answer.Length;
    int PortCount=>Renal?3:4;
    int PlacedPorts=>PortPhase?step-Task.answer.Length:Task?.kind=="assembly"?0:PortCount;
    Vector3 PortEntry(int i){
        float x=(i-(PortCount-1)*.5f)*(Renal?.155f:.108f);
        float z=-.645f+(Renal?(i==1?-.067f:.035f):(i==1||i==2?-.046f:.053f));
        return V(x,FieldSurface(x,z),z);
    }
    Vector3 PortHead(int i){
        var p=PortEntry(i);
        return p+V(p.x*.115f,.115f,(p.z+.645f)*.21f);
    }
    Vector3 PortHub(int i)=>Vector3.Lerp(PortEntry(i),PortHead(i),.644f);
    Quaternion PortRotation(int i)=>Quaternion.FromToRotation(Vector3.right,(PortHead(i)-PortEntry(i)).normalized);
    Transform PortBand(Transform root,Vector3 a,Vector3 b,float radius,int color){
        Transform cylinder=assets.Shape(root,(a+b)*.5f,V(radius*2,(b-a).magnitude*.5f,radius*2),color,PrimitiveType.Cylinder);
        cylinder.localRotation=Quaternion.FromToRotation(Vector3.up,(b-a).normalized);
        return cylinder;
    }
    void PortTag(Transform root,int i,float size){
        assets.Shape(root,Vector3.zero,V(size,size,.004f),Ink);
        SurfaceLabel(root,V(0,0,-.0022f),(i+1).ToString(),size*.79f,size*.84f,White);
    }
    Transform PortModel(Transform parent,int i,Vector3 center,Quaternion rotation,bool atBody){
        var t=Node("鞘卡 · "+(i+1),parent,center);
        t.localRotation=rotation;
        // Keep the socket pivot stable for animation and align the open end of the
        // assembled cap with PortHead. The in-tray obturator is not left in situ.
        const float scale=1.17f;
        var origin=V(.041f-.0943f*scale,0,0);
        assets.Piece("in09",t,origin,scale);
        if(!atBody)assets.Piece("fitCore",t,origin+V(.0135f*scale,0,0),scale);
        var tag=Node("鞘卡侧标",t,V(.0025f,.001f,-.024f));
        tag.localRotation=Quaternion.Euler(0,0,-90);PortTag(tag,i,.021f);
        if(atBody){
            // Keep the top aperture and white valve readable.
            tag=Node("鞘卡顶标",t,V(.043f,.031f,0));
            tag.localRotation=Quaternion.LookRotation(Vector3.left,Vector3.forward);
            PortTag(tag,i,.021f);
        }
        return t;
    }
    void ShowPorts(){
        if(!(Code=="S04"||Code=="S05"||Code=="C04"))return;
        DrawAbdominalField();
        if(role=="C"&&Task.kind!="ports"&&Task.kind!="laser")return;
        for(int i=0;i<PlacedPorts;i++){
            var entry=PortEntry(i);
            var n=(PortHead(i)-entry).normalized;
            float x=entry.x,z=entry.z;
            var normal=V(FieldSurface(x-.002f,z)-FieldSurface(x+.002f,z),.004f,FieldSurface(x,z-.002f)-FieldSurface(x,z+.002f)).normalized;
            PortBand(stations,entry-normal*.003f,entry+normal*.003f,.027f,0xAD715A);
            PortBand(stations,entry,entry+normal*.004f,.0205f,0xF1C3A0);
            PortBand(stations,entry,entry+n*.007f,.014f,MetalShade);
            PortModel(stations,i,PortHub(i),PortRotation(i),true);
            if(role!="S"||Task.kind=="assembly"||Task.kind=="armset")continue;
            int arm=Retro?i+1:i;
            if(Task.kind=="dock"&&Task.arm<=arm)continue;
            ConnectPort(i,arm);
        }
    }
    // Rigid coupler from each active lower arm housing to its own indwelling port.
    void ConnectPort(int i,int arm){
        var head=PortHead(i);
        var lead=(ArmPort(arm)+V(0,0,.097f)-head).normalized;
        PortBand(stations,head,head+lead*.074f,.0125f,MetalShade);
        PortBand(stations,head-lead*.009f,head+lead*.018f,.0316f,White);
        PortBand(stations,head+lead*.009f,head+lead*.016f,.0324f,Ports[arm]);
        PortBand(stations,head+lead*.027f,head+lead*.051f,.017f,Alloy);
    }
    void PortPlacement(){
        var next=PlacedPorts;
        bool holding=carrying>=0;
        string count="    "+next+" / "+PortCount;
        objective=(holding?"走到手术床旁，按住腹部 "+(carrying+1)+" 号标记置入鞘卡":"从器械车上拿起组装好的 "+(next+1)+" 号鞘卡")+count;
        CartBase();
        for(int i=0;i<PortCount;i++){
            int k=i;
            var tray=Basket(i,PortCount);
            string name=(i+1)+" 号鞘卡";
            bool done=i<next;
            InstrumentTray(tray,name,i,done||carrying==i);
            var grip=tray+V(.052f,0,0);
            if(done)continue;
            if(carrying==i){
                carried=PortModel(transform,i,Vector3.zero,Quaternion.identity,false);
                Follow();ReturnTo("放回 "+name,grip);
            }else{
                PortModel(stations,i,grip,Quaternion.identity,false);
                if(!holding)Add("取 "+name,grip,()=>{
                    if(k!=next){Error("请按照托盘编号顺序取用");return;}
                    carrying=k;Rebuild();Pop("已拿起 "+name+"，到床旁确认标记");
                },i==next,.13f,1.68f);
            }
            if(!holding)continue;
            var mark=PortEntry(i)+V(0,.009f,0);
            int color=exam||i!=next?Slate:Green;
            var marker=Node("训练标记 "+(i+1),stations,mark);
            marker.localRotation=Quaternion.Euler(90,0,0);
            PortBand(marker,V(0,0,-.002f),V(0,0,.003f),.033f,color);
            SurfaceLabel(marker,V(0,0,-.003f),(i+1).ToString(),.038f,.044f,White);
            Add("置入腹部 "+(i+1)+" 号位",mark,()=>{
                if(k!=carrying||k!=next){Error("标记不匹配，鞘卡仍在手中");return;}
                LogStep("腹部鞘卡就位    "+(k+1)+" / "+PortCount);
                step++;carrying=-1;Sound(2);
                if(PlacedPorts==PortCount)Finish();else Rebuild();
                Pop("已就位    "+name+"    "+(k+1)+" / "+PortCount);
            },k==next,.054f,1.58f,.52f);
        }
    }
}

