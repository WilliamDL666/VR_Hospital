using System;
using UnityEngine;
using static PanelUI;

public sealed partial class NursingLab {
    void DrawTriUI(){
        ui.Clear();
        const int navy=0x112B3C;
        ui.Panel(25,18,1230,67,navy,.97f);
        ui.Icon(Glyph.Cube,46,36,30,Mint);
        string family=tri.test?"附件自测  /  不计分":tri.Named?"器械图谱":"器械观察";
        ui.Label(family,88,18,tri.test?182:105,66,19,Mint,true);
        int bar=tri.test?277:191;
        ui.Box(bar,36,1,31,White,.24f);
        string title=tri.Named?InstrumentNames[tri.id]:tri.test?"请选择器械名称":"请观察器械结构";
        if(tri.Browse)title="I"+tri.id.ToString("00")+"     "+title;
        if(tri.test)title=(tri.id-8)+" / 7     "+title;
        ui.Label(title,bar+25,18,540,66,23,White,true);
        if(tri.Browse){
            var prev=ui.Link(819,29,110,44,()=>TriBrowse(-1));
            ui.Icon(Glyph.Back,7,12,20,Muted,prev);
            ui.Label("上一件",29,0,73,44,17,Ice,false,Mid,prev);
            var next=ui.Link(934,29,110,44,()=>TriBrowse(1));
            ui.Label("下一件",5,0,73,44,17,Ice,false,Mid,next);
            ui.Icon(Glyph.Arrow,80,12,20,Muted,next);
        }else if(tri.board)ui.Button("回到器械台",856,30,188,42,()=>ShowScopeTable(tri.id),Ice,18);
        ui.Button(player.vr?"返回   B":"返回   Esc",1074,30,158,42,ExitDetail,Green,18);
        if(tri.test)DrawTriQuiz();

        if(tri.Trio){
            ui.Tag("整件原比例",53,tri.test?165:96,111,Ink);
            ui.Box(49,283,1182,1,Ink,.18f);
            for(int n=0;n<3;n++){
                int k=n,x=230+n*410;
                if(n!=0)ui.Box(x-205,308,1,272,Ink,.16f);
                // The entire panel, including the rendered part, is a target.
                var zone=ui.Link(x-191,300,382,288,()=>TriSelect((TriView)((int)TriView.A+k)));
                zone.gameObject.name="打开 "+TriName(k);
                ui.Round(59,235,264,43,navy,.92f,zone,21);
                ui.Label(((char)('A'+n)).ToString(),68,235,45,43,17,Mint,true,Mid,zone);
                ui.Box(117,246,1,21,White,.25f,zone);
                ui.Label(TriName(n),127,235,149,43,18,White,true,Mid,zone);
                ui.Icon(Glyph.Focus,287,246,21,Mint,zone);
            }
        }else{
            ui.Panel(198,542,884,55,navy,.94f);
            string help=player.vr?"左摇杆旋转      右摇杆缩放":(tri.Wrist?"左键转动腕部":"左键旋转")+"     右键平移     滚轮缩放";
            ui.Icon(tri.Wrist?Glyph.Focus:Glyph.Mouse,223,558,23,Mint);
            ui.Label(help,262,542,400,55,17,Ice);
            ui.Box(667,555,1,29,White,.2f);
            ui.GlyphKey(Glyph.Minus,"缩小",682,548,()=>TriZoom(1/1.2f),Mint);
            tri.magnification=ui.Label("",726,542,84,55,17,White,true,Mid);
            ui.GlyphKey(Glyph.Plus,"放大",809,548,()=>TriZoom(1.2f),Mint);
            ui.Box(868,555,1,29,White,.2f);
            var reset=ui.Link(891,548,168,44,TriReset);
            ui.Icon(Glyph.Restart,10,11,22,Mint,reset);
            ui.Label(player.vr?"恢复视角":"恢复视角   R",40,0,125,44,17,White,false,Mid,reset);
            TriPose();
        }
        ui.Panel(25,617,1230,80,navy,.97f);
        bool hasWrist=tri.id<=8;
        float w=hasWrist?171:214;
        void Tab(TriView mode,string name,float x,float width){
            bool current=tri.mode==mode;
            RectTransform tile=ui.Tile(x,632,width,50,()=>TriSelect(mode),current?Green:navy,current?1:0,!current);
            ui.Label(name,3,0,width-6,50,18,current?White:Ice,current,Mid,tile);
            if(current)ui.Round((width-36)*.5f,46,36,3,Mint,1,tile);
        }
        Tab(TriView.Full,"整件",43,101);
        Tab(TriView.Explode,"分解",149,101);
        Tab(TriView.Trio,"三段对照",255,137);
        ui.Box(408,641,1,32,White,.23f);
        for(int n=0;n<3;n++)Tab((TriView)((int)TriView.A+n),((char)('A'+n))+"   "+TriName(n),425+n*(w+6),w);
        if(hasWrist){
            ui.Box(971,641,1,32,White,.23f);
            Tab(TriView.Wrist,"腕部微距",988,167);
        }
        ui.Icon(Glyph.Eye,1183,645,24,Mint);
        if(tri.Trio){
            // A caption distinguishes independently fitted views from actual
            // dimensions. The single instrument above retains its proportions.
            ui.Label(player.vr?"各段独立缩放   ·   选择分段查看":"各段独立缩放   ·   点击分段或按 1 / 2 / 3 查看",841,tri.test?162:94,387,30,15,Ink,false,TextAnchor.MiddleRight);
        }
        ui.CursorMark();
    }
    void DrawTriQuiz(){
        int id=tri.id;
        ui.Panel(119,102,1042,56,Night,.94f);
        if(tri.picked==0){
            int pair=id==9?10:id==10?9:id==11?12:id==12?11:id==13?14:id==14?13:11;
            int[] actual={id,pair,id<=10?13:id<=12?10:9};
            for(int n=0;n<3;n++){
                int choice=actual[(n+id*2)%3];
                ui.Button(InstrumentNames[choice],134+n*341,109,330,42,()=>OpenTriStudio(id,tri.mode,true,true,choice),Ice,17);
            }
        }else{
            bool right=tri.picked==id;
            ui.Label((right?"正确     ":"请再核对     ")+InstrumentNames[id],151,104,520,52,19,right?Mint:Amber,true);
            ui.Button("再试一次",741,109,175,42,()=>ShowInstrument(id,false,true,true),Ice,17);
            ui.Button(id==15?"重新练习":"下一件",933,109,209,42,()=>ShowInstrument(id==15?9:id+1,false,true,true),Green,17);
        }
    }
}
