using UnityEngine;
using static PanelUI;
using static LabAssets;

public sealed partial class NursingLab {
    // The same two meshes can be picked up and rotated from the teaching table.
    // Do not expose these labelled actions during scored recognition.
    Transform scopeBoard;
    int selectedForm;
    bool ScopeTableInput(bool over){
        if(TriInput(over))return true;
        if(!scopeBoard||specimen!=scopeBoard||page!=Page.Detail)return false;
        if(player.back||(!player.vr&&LabInput.GetKeyDown(KeyCode.I))){ExitDetail();return true;}
        if(player.vr)return true;
        if(!over){
            if(LabInput.GetKeyDown(KeyCode.E))InspectFromBoard(selectedForm);
            else if(LabInput.GetKeyDown(KeyCode.Tab))return true;
            else if(LabInput.GetMouseButtonDown(1))InspectFromBoard(ui.pointer.y<486?15:9);
            else if(LabInput.GetMouseButtonDown(0)){
                var uv=ui.pointer;
                int id=uv.y>=486&&uv.y<637&&uv.x>340&&uv.x<890?9:uv.y>81&&uv.y<486&&uv.x>94&&uv.x<1165?15:0;
                if(id!=0)InspectFromBoard(id);
            }
        }
        return true;
    }
    void InspectFromBoard(int id){
        OpenTriStudio(id,TriView.Full,true,false,0,true);
    }
    void ShowScopeTable(int focusId=9){
        if(exam)return;
        selectedForm=focusId;
        ClearNode(ref specimen);
        OpenDetail();
        scopeBoard=specimen=Node("器械台 · 镜头与外鞘",player.eye.transform,V(0,0,player.vr?1.71f:1.04f));
        inspection=Node("蓝色无菌巾",scopeBoard);
        float k=player.vr?3.78f:2f*1.04f*Mathf.Tan(player.eye.fieldOfView*.5f*Mathf.Deg2Rad)/.466f*Mathf.Min(1,player.eye.aspect*720f/1280f);
        inspection.localScale=Vector3.one*k;
        assets.Piece("sc9Field",inspection);
        assets.Piece(ReferenceKey(15),inspection,V(-.023f,.021f,-.0315f));
        assets.Piece(ReferenceKey(9),inspection,V(-.035f,-.118f,-.025f),1.31f);
        ui.Round(18,15,257,43,Night,.84f,null,20);
        ui.Label("洗手护士    /    器械识别",41,15,276,43,18,White,true);
        ui.Button(player.vr?"返回   B":"返回   Esc",1125,16,137,42,ExitDetail,Green,18);
        void Tag(int id,string name,int x,int y){
            int tint=focusId==id?Mint:White;
            var link=ui.Tile(x,y,150,42,()=>InspectFromBoard(id),Night,.83f,true);
            ui.Label(name,0,0,150,42,18,tint,true,Mid,link);
            ui.Round(x-20,y+17,8,8,tint);
            ui.Box(x-15,y+20,15,1.5f,tint);
        }
        Tag(15,"30° 内窥镜",1040,430);
        Tag(9,"穿刺器外鞘",886,528);
        float l=focusId==9?374:77,r=focusId==9?837:1206,t=focusId==9?490:50,b=focusId==9?635:482;
        for(int j=0;j<4;j++){
            float x=j%2==0?l:r, y=j<2?t:b;
            ui.Box(x-(j%2==0?0:17),y,19,2,Mint,.9f);
            ui.Box(x,y-(j<2?0:17),2,19,Mint,.9f);
        }
        var hint=ui.Tile(453,650,374,48,()=>InspectFromBoard(focusId),Night,.87f,true);
        ui.Label(player.vr?"选择器械标签   拿起观察":"E  拿起观察      鼠标右键  查看",0,0,374,48,18,White,true,Mid,hint);
        ui.CursorMark();
    }
}




