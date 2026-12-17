using System.Collections.Generic;
using UnityEngine;
using static LabAssets;
using static PanelUI;

public sealed partial class NursingLab {
    static readonly Vector3 CartPivot=V(3.711f,0,1.212f);
    const float VisionBayScale=.78f;
    static readonly Vector3 FeedbackFace=V(3.705f,1.647f,1.014f);
    static Vector3 ToBay(Vector3 pos)=>(pos-EnergyFace)/VisionBayScale;
    static Vector3 FromBay(Vector3 local)=>EnergyFace+local*VisionBayScale;
    // The walkthrough floor uses its own dvTower transform. All offsets are
    // measured once from that same FBX rather than authoring a second layout.
    public static void FitVisionTower(LabAssets src,Transform frame,Vector3 towerPosition){
        var delta=towerPosition-CartPivot;
        src.Piece("vi9Energy",frame,EnergyFace+delta,VisionBayScale);
        src.Piece("vi9Flow",frame,FlowFace+delta,VisionBayScale);
        src.Piece("vi9Camera",frame,CameraFace+delta,VisionBayScale);
    }
    readonly Dictionary<int,Material> vi9Finishes=new Dictionary<int,Material>();
    Material DevicePaint(int type,int color=0xFFFFFF){
        int id=(type<<24)|color;
        if(!vi9Finishes.TryGetValue(id,out var paint)){
            var shader=Resources.Load<Shader>("VisionShell9");
            paint=new Material(shader);
            paint.SetFloat("_Type",type);paint.SetColor("_Tint",Tint(color));
            vi9Finishes.Add(id,paint);
        }
        return paint;
    }
    Transform CabinetPanel(string name,Transform parent,Vector3 point,int type){
        var part=assets.Piece(name,parent,point);
        var visual=part.GetComponentInChildren<MeshRenderer>();
        if(visual)visual.sharedMaterial=DevicePaint(type);
        return part;
    }
    void CutKey(Vector3 point,Vector3 bounds,int color,bool round=true){
        var stamp=Block(point,bounds,color);
        stamp.GetComponent<MeshRenderer>().sharedMaterial=DevicePaint(round?3:4,color);
    }
    void DrawVision(VisionState state,bool feed,bool interactive){
        assets.Piece("dvTower",stations,CartPivot);
        if(interactive)visionKeys.Clear();
        var rack=stations;
        try{
            // Each panel and its display controls share the same frame. Convert
            // the raycast targets back to room metres in DrawPanelOverlays.
            stations=Node("C03 • equipment inserts",rack,EnergyFace);
            stations.localScale=Vector3.one*VisionBayScale;
            CabinetPanel("vi9Energy",stations,Vector3.zero,0);
            CabinetPanel("vi9Flow",stations,ToBay(FlowFace),1);
            assets.Piece("vi9Camera",stations,ToBay(CameraFace));
            if(interactive)assets.Piece("vi9Strip",stations,ToBay(FeedbackFace));
            DrawPanelOverlays(state,feed,interactive);
            if(feed){
                stations=Node("C03 • live display",rack,MonitorFace);
                stations.localScale=Vector3.one*.706f;
                SimulationVideo();
            }
        }finally{stations=rack;}
    }
}
