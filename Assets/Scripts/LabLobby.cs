using System;
using System.Linq;
using UnityEngine;
using static PanelUI;
using static PanelUI.Glyph;

public sealed partial class NursingLab {
    string preferred="S";
    bool leaving;
    void ToggleSound(){
        muted=!muted;PlayerPrefs.SetInt("quiet",muted?1:0);
        if(muted)sound.Stop();else sound.PlayOneShot(ding);
        switch(page){
            case Page.Home:Home();break;case Page.Selection:Select();break;
            case Page.Pause:Pause();break;case Page.Help:Help();break;
            case Page.Review:Review(opened,reviewPage,flagsOnly);break;
            case Page.History:History(historyPage);break;default:Results();break;
        }
    }
    void Base(Page p){
        player.uniform=false;player.SetLock(false);page=p;ui.Clear();
        ui.Cover(p==Page.Home);
        ui.Icon(Mark,42,16,42,Mint);
        ui.Label("手术护理实训",94,12,235,48,21,White,true);
        if(p==Page.Pause){
            ui.Label("暂停中",520,13,240,46,18,Mint,false,Mid);
        }else{
            Nav("训练大厅",376,Page.Home,Home);
            Nav("专项练习",506,Page.Selection,Select);
            Nav("楼层漫游",636,Page.Tour,StartTour);
            Nav("实训记录",766,Page.History,()=>History(0));
            ui.GlyphKey(Glyph.Help,"操作说明",1084,14,Help,p==Page.Help?Mint:White);
        }
        ui.GlyphKey(muted?Mute:Glyph.Sound,muted?"开启声音":"关闭声音",1138,14,ToggleSound,muted?Muted:White);
        if(p!=Page.Pause)ui.GlyphKey(p==Page.Home?Glyph.Exit:Glyph.Home,p==Page.Home?"退出":"返回大厅",1192,14,p==Page.Home?(Action)QuitDialog:Home);
    }
    void Nav(string title,float x,Page dest,Action run){
        bool active=page==dest||dest==Page.History&&page==Page.Review;
        var tab=ui.Link(x,12,120,49,run);
        ui.Label(title,0,0,120,47,18,active?Mint:White,active,Mid,tab);
        if(active)ui.Round(x+26,71,68,4,Mint);
    }
    void ModeOption(bool assessment,int x){
        bool chosen=exam==assessment;
        var t=ui.Tile(x,302,194,43,()=>{exam=assessment;Home();},chosen?Slate:Night,chosen?1:0,!chosen);
        ui.Icon(assessment?Glyph.List:Glyph.Focus,29,9,25,chosen?Mint:Muted,t);
        ui.Label(assessment?"模拟考核":"引导培训",64,0,118,42,18,chosen?White:Muted,chosen,TextAnchor.MiddleLeft,t);
    }
    void RoleOption(bool scrub,int x){
        string job=scrub?"S":"C";
        bool active=preferred==job;
        if(active)ui.Round(x-2,383,200,85,Mint);
        var t=ui.Tile(x,385,196,81,()=>{preferred=job;Home();},active?0x103D46:Ink,.99f);
        ui.Icon(scrub?Scrub:Coat,12,20,40,active?Mint:Muted,t);
        ui.Label(scrub?"洗手护士":"巡回护士",61,11,112,31,19,White,true,TextAnchor.MiddleLeft,t);
        ui.Label(scrub?"5 个模块":"4 个模块",62,43,112,25,15,active?SoftGreen:Muted,false,TextAnchor.MiddleLeft,t);
        if(active)ui.Icon(Check,166,9,21,Mint,t);
    }
    void EnterRole(){Begin(preferred);}
    void Home(){
        leaving=false;ResetStock();ClearArea();sound.Stop();Base(Page.Home);
        ui.Box(65,143,31,2,Mint);
        ui.Label("机器人辅助手术",106,124,400,39,17,Mint);
        ui.Label("达芬奇手术护理",62,162,560,76,56,White,true);
        ui.Label("前列腺癌根治术   /   肾部分切除术",66,238,490,36,19,Muted);
        ui.Round(64,298,410,51,Night,.87f);
        ModeOption(false,68);ModeOption(true,276);
        ui.Label(exam?"换装后选术式，独立完成病例考核。":"换装后选术式，练习时可辅助到站。",66,350,488,28,15,Muted);
        RoleOption(true,65);RoleOption(false,277);
        if(preferred=="S"){
            var order=ui.Link(58,475,422,40,()=>{identificationFirst=!identificationFirst;Home();});
            ui.Icon(Flip,6,9,21,Mint,order);
            ui.Label(identificationFirst?"器械识别优先":"术前备物优先",35,0,195,38,16,White,false,TextAnchor.MiddleLeft,order);
            ui.Label("切换顺序",260,0,148,38,15,Mint,false,TextAnchor.MiddleRight,order);
        }else ui.Label("体位管理、机械臂装配、连接与停靠",66,475,447,38,16,Muted);
        var start=ui.Tile(65,531,408,63,EnterRole,Mint);
        ui.Icon(Play,20,16,30,Night,start);
        ui.Label(exam?"开始考核":"开始训练",66,-1,233,63,22,Night,true,TextAnchor.MiddleLeft,start);
        if(!player.vr)ui.Tag("Enter",326,20,60,Ink,start);
        ui.Primary(EnterRole);
        var tourLink=ui.Tile(956,540,271,71,StartTour,Night,.89f);
        ui.Icon(Map,14,16,38,Mint,tourLink);
        ui.Label("楼层漫游",64,6,156,32,19,White,true,TextAnchor.MiddleLeft,tourLink);
        ui.Label("手术中心   /   8 间",65,35,165,27,14,Muted,false,TextAnchor.MiddleLeft,tourLink);
        ui.Icon(Go,223,21,27,Mint,tourLink);
        ui.Box(0,647,1280,73,Night,.86f);
        ui.Box(46,647,1188,1,White,.13f);
        ui.Icon(player.vr?Aim:Mouse,59,670,26,Mint);
        string hint=player.failed?"未连接头显，当前使用键鼠":player.vr?"扳机选择     左摇杆行走     右摇杆转向     B 暂停":"左键点地行走    /    右键转向    /    点物品或按 E 交互";
        ui.Label(hint,94,656,607,54,16,Ice);
        string last=PlayerPrefs.GetString("last","");
        ui.Label(last==""?player.Mode:"上次    "+last,715,656,511,54,16,Muted,false,TextAnchor.MiddleRight);
        ui.CursorMark();
    }
    void Select(){
        exam=false;Base(Page.Selection);
        ui.Label("专项练习",101,108,450,61,36,White,true);
        ui.Label("选择模块后选择术式，无需重复入区换装。",104,169,746,33,17,Muted);
        int col=0;
        foreach(var id in new[]{"S","C"}){
            int x=102+col*551;
            ui.Icon(id=="S"?Scrub:Coat,x,223,34,Mint);
            ui.Label(id=="S"?"洗手护士":"巡回护士",x+44,218,325,42,22,White,true);
            int row=0;
            foreach(var m in assets.course.modules.Where(a=>a.id.StartsWith(id))){
                var item=m;
                int y=277+66*row++;
                var key=ui.Tile(x,y,515,54,()=>SelectForModule(id,item.id),Slate,.96f);
                ui.Tag(m.id,16,16,54,Mint,key);
                ui.Label(m.title,87,0,276,53,18,White,false,TextAnchor.MiddleLeft,key);
                ui.Label(m.points+" 分",365,0,90,53,16,Muted,false,TextAnchor.MiddleRight,key);
                ui.Icon(More,469,15,24,Mint,key);
            }
            col++;
        }
        ui.Button("返回大厅",978,633,190,46,Home,Ink,17);ui.CursorMark();
    }
    void QuitDialog(){
        leaving=true;ui.Clear();ui.Cover(false);
        Dialog("退出实训程序？","已完成的训练记录保留在本机。","留在大厅",Home,"退出程序",()=>Application.Quit());
    }
    void Dialog(string title,string info,string stay,Action keep,string confirm,Action leave){
        ui.Round(396,214,488,280,Ice);
        ui.Label(title,414,242,452,61,29,Ink,true,Mid);
        ui.Label(info,414,308,452,42,18,Grey,false,Mid);
        ui.Button(stay,429,397,202,53,keep,Green,19);
        var key=ui.Tile(649,397,202,53,leave,Alert);
        ui.Label(confirm,0,0,202,52,19,White,true,Mid,key);
        ui.Primary(keep);ui.CursorMark();
    }
    void AskAbandon(){
        ui.Clear();leaving=true;ui.Cover(false);
        Dialog("结束本次训练？","本次进度尚未结算，离开后将丢失。","继续训练",Resume,"放弃并返回",Home);
    }
    void Pause(){
        if(page!=Page.Pause)pauseStamp=Time.unscaledTime;
        Base(Page.Pause);ui.Round(422,165,436,397,Ink,.98f);
        ui.Icon(Glyph.Pause,615,202,50,Mint);
        ui.Label("实训暂停",438,260,404,57,32,White,true,Mid);
        ui.Label(Job+"    /    "+(prep<7?Title:CaseLabel+"    /    "+Title),333,316,614,43,19,Muted,false,Mid);
        ui.Button("继续实训",466,386,348,57,Resume,Green,21);
        ui.Button("结束并返回大厅",466,462,348,51,AskAbandon,Ink,18);
        ui.Primary(Resume);ui.CursorMark();
    }
}
