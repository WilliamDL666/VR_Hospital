using System;
using System.Linq;
using UnityEngine;
using static PanelUI;
using static LabAssets;

// A case is local to one training session. Original questions remain immutable.
public sealed partial class NursingLab {
    [Serializable] sealed class RenalBank {
        public TaskData[] abdominal,lumbar,common;
    }
    enum Operation { Unassigned,Prostate,RightAbdominal,RightLumbar }
    Operation operation,pendingOperation;
    RenalBank renalBank;
    bool caseShortcut;
    bool Renal=>operation==Operation.RightAbdominal||operation==Operation.RightLumbar;
    bool Retro=>operation==Operation.RightLumbar;
    string RouteName=>Retro?"经腰":"经腹";
    string CaseLabel=>Renal?"右肾部分切除术 · "+RouteName:operation==Operation.Prostate?"前列腺癌根治术":"待选术式";
    string ShortCase=>Renal?"肾部分切除 · "+RouteName:"前列腺癌根治术";
    void SelectTasks(){
        var all=assets.course.questions.AsEnumerable();
        if(Renal){
            if(renalBank==null)renalBank=JsonUtility.FromJson<RenalBank>(Resources.Load<TextAsset>("renal").text);
            // Pick a complete replacement module, never append old case questions.
            var replacements=renalBank.common.Concat(Retro?renalBank.lumbar:renalBank.abdominal).ToLookup(t=>t.m);
            all=assets.course.modules.SelectMany(m=>replacements.Contains(m.id)?replacements[m.id]:
                assets.course.questions.Where(t=>t.m==m.id));
        }
        tasks=all.Where(q=>only!=""?q.m==only:q.m.StartsWith(role)).ToArray();
        if(only==""&&role=="C"){
            // The supplied recording sets the region and direction before wiring.
            tasks=tasks.OrderBy(q=>q.m=="C01"?0:q.m=="C02"?1:q.kind=="region"||q.kind=="side"?2:q.m=="C03"?3:4).ToArray();
        }
        index=part=step=0;
        points.Clear();errors.Clear();selections.Clear();deducted=0;
        ArrangeTasks();
        foreach(var group in tasks.GroupBy(q=>q.m)){
            string code=group.Key;
            float goal=assets.course.modules.First(m=>m.id==code).points;
            if(Mathf.Abs(group.Sum(q=>q.points)-goal)>.01f)throw new InvalidOperationException("Module score mismatch "+code);
            points[code]=0;errors[code]=0;
        }
    }
    void RecordCase(){
        journal.procedure=CaseLabel;
        LogStep("选择术式   "+CaseLabel+"    /    "+Job);
    }
    void SelectForModule(string job,string module){
        role=job;only=module;exam=false;
        OpenCase(true);
    }
    void OpenCase(bool shortcut){
        caseShortcut=shortcut;
        pendingOperation=Operation.Unassigned;
        if(!shortcut){
            ClearNode(ref carried);targets.Clear();EndDwell();CancelWalk();
            player.uniform=true;
        }
        player.SetLock(false);sound.Stop();
        DrawCase();
    }
    void ChoosePending(Operation choice){
        if(page!=Page.Procedure||choice==Operation.RightLumbar&&role!="S")return;
        pendingOperation=choice;Sound(2,.54f);DrawCase();
    }
    void ConfirmCase(){
        if(page!=Page.Procedure||pendingOperation==Operation.Unassigned)return;
        if(role!="S"&&pendingOperation==Operation.RightLumbar)return;
        requireRelease=true;
        if(caseShortcut){
            Begin(role,only,pendingOperation);
            return;
        }
        operation=pendingOperation;
        SelectTasks();RecordCase();
        page=Page.Work;Rebuild();Pop("已选择    "+CaseLabel);
    }
    void CaseKeys(){
        if(LabInput.GetKeyDown(KeyCode.Alpha1)||LabInput.GetKeyDown(KeyCode.Keypad1))ChoosePending(Operation.Prostate);
        else if(LabInput.GetKeyDown(KeyCode.Alpha2)||LabInput.GetKeyDown(KeyCode.Keypad2))ChoosePending(Operation.RightAbdominal);
        else if(role=="S"&&(LabInput.GetKeyDown(KeyCode.Alpha3)||LabInput.GetKeyDown(KeyCode.Keypad3)))ChoosePending(Operation.RightLumbar);
    }
    void DrawCase(){
        page=Page.Procedure;
        ui.Clear();ui.Cover(false);
        bool renal=pendingOperation==Operation.RightAbdominal||pendingOperation==Operation.RightLumbar;
        bool valid=pendingOperation!=Operation.Unassigned;
        ui.Icon(Glyph.Mark,47,17,40,Mint);
        ui.Label("手术护理实训",100,11,244,52,21,White,true);
        ui.Label(CurrentMode+"    /    "+Job,391,12,495,50,18,Mint,true,Mid);
        var back=ui.Tile(1077,15,154,44,()=>{if(caseShortcut)Select();else Home();},Slate,.92f,true);
        ui.Icon(Glyph.Back,12,11,22,Mint,back);
        ui.Label(caseShortcut?"返回专项":"返回大厅",39,0,104,44,17,White,true,Mid,back);
        ui.Label("选择术式",107,100,540,66,39,White,true);
        string status=caseShortcut?only+"    /    "+assets.course.modules.First(m=>m.id==only).title:
            "更衣完成    /    "+(role=="S"?"短袖消毒衣":"长袖消毒衣");
        ui.Label(status,640,109,532,48,18,Mint,false,TextAnchor.MiddleRight);
        ui.Label("本次任务和评分将按所选病例加载。",110,165,904,37,18,Muted);
        for(int i=0;i<2;i++){
            int x=110+540*i;
            bool right=i==1,selected=right?renal:pendingOperation==Operation.Prostate;
            string caption=right?"肾部分切除术":"前列腺癌根治术";
            string line=right?(role=="S"?"三臂配置   /   器械匹配   /   术中配合":"体位用品   /   床旁摆位   /   平台车定位"):
                (role=="S"?"四臂配置   /   器械装配   /   术中配合":"体位准备   /   设备接线   /   平台车定位");
            ui.Round(x-2,224,524,185,selected?Mint:0x395264,1,null,13);
            var card=ui.Tile(x,226,520,181,()=>ChoosePending(right?Operation.RightAbdominal:Operation.Prostate),selected?0x104642:Ink,1,true);
            ui.Label(right?"02    /    右肾病例":"01    /    前列腺病例",28,16,328,33,16,selected?Mint:Muted,true,TextAnchor.MiddleLeft,card);
            ui.Label(caption,27,52,453,55,31,White,true,TextAnchor.MiddleLeft,card);
            ui.Label(line,28,116,480,40,17,selected?Mint:Ice,false,TextAnchor.MiddleLeft,card);
            ui.Round(452,24,37,37,selected?Mint:Slate,1,card,18);
            ui.Icon(selected?Glyph.Check:Glyph.Go,459,31,23,selected?Night:Muted,card);
        }
        ui.Round(108,436,1064,94,Night,.91f,null,11);
        if(role=="S"&&renal){
            ui.Label("右肾入路",135,448,260,37,20,White,true);
            ui.Label("两种入路分别练习和计分",135,484,325,28,15,Muted);
            for(int j=0;j<2;j++){
                bool backWay=j==1;
                var value=backWay?Operation.RightLumbar:Operation.RightAbdominal;
                bool chosen=pendingOperation==value;
                var tab=ui.Tile(550+j*304,455,285,55,()=>ChoosePending(value),chosen?Mint:Slate,.99f,true);
                ui.Label((chosen?"✓    ":"")+(backWay?"经腰入路":"经腹入路"),0,0,285,55,19,chosen?Night:White,true,Mid,tab);
            }
        }else{
            ui.Icon(Glyph.Info,135,464,33,Mint);
            string detail=!valid?"请选择一个术式。确认后，本次流程将保留该选择。":
                renal?"巡回护士病例采用右肾经腹入路，按本例清单完成体位管理与设备配合。":
                "沿用前列腺癌根治术的任务、物品清单和评分。";
            ui.Label(detail,189,448,949,68,19,Ice);
        }
        string tips=player.vr?"手柄指向选项，按扳机选择并确认":role=="S"?"1  前列腺    /    2  肾 · 经腹    /    3  肾 · 经腰    /    Enter  确认":"1  前列腺    /    2  肾 · 经腹    /    Enter  确认";
        ui.Label(tips,110,569,694,64,16,Muted);
        if(valid){
            var next=ui.Tile(815,567,355,65,ConfirmCase,Mint);
            ui.Label(caseShortcut?"确认并开始专项":"确认术式，继续入区",18,0,290,64,21,Night,true,Mid,next);
            ui.Icon(Glyph.Go,304,18,29,Night,next);ui.Primary(ConfirmCase);
        }else{
            ui.Round(815,567,355,65,Slate);
            ui.Label("等待选择术式",815,567,355,65,19,Muted,true,Mid);
        }
        ui.CursorMark();
    }
    void ArmSelection(){
        var q=Task;
        string codes=string.Join("、",selections.OrderBy(v=>v).Select(v=>(v+1).ToString()));
        bool full=selections.Count==3;
        objective=RouteName+"入路   "+(full?"按住确认台提交三臂组合":"按下机械臂控制钮选择三支臂")+"   "+selections.Count+" / 3";
        ui.Panel(24,161,315,96,Night,.945f);
        ui.Label("已选臂号    "+(codes==""?"待选择":codes),39,168,287,38,19,Mint,true);
        ui.Label("再次触碰已亮的按钮可取消",39,208,284,37,16,Muted);
        for(int i=0;i<4;i++){
            int k=i;var p=ArmPort(i)+V(0,.277f,-.04f);
            bool on=selections.Contains(i);
            ControlHousing(p,i,on);ArmSocket(ArmPort(i),i,false,false);
            Add((on?"取消 ":"选择 ")+(i+1)+" 号臂",p,()=>{
                if(!selections.Remove(k)){
                    if(selections.Count==3){Pop("请先取消一个已选臂号");return;}
                    selections.Add(k);
                }
                Sound(2);Rebuild();
            },!full&&!on&&q.answer.Contains(k),.128f,2.5f);
        }
        var center=V(-.625f,1.29f,-.855f);
        Block(center+V(0,-.2f,.048f),V(.045f,.39f,.067f),MetalShade);
        Block(center,V(.46f,.15f,.047f),Slate);
        Block(center-V(0,0,.03f),V(.425f,.12f,.018f),full?Green:Ink);
        SurfaceLabel(stations,center-V(0,0,.043f),full?"确认臂号":"选择三支臂",.319f,.082f,White);
        Add("确认臂号",center,()=>{
            if(!full){Pop("需要选三支机械臂");return;}
            LogStep(RouteName+"   臂号 "+codes);
            if(!selections.SetEquals(q.answer)){
                selections.Clear();Rebuild();Error("所选臂号与本病例不符，请重选");return;
            }
            Sound(2);Finish();
        },full,.188f,2.56f,.45f);
    }
    bool UnusedArm(int arm)=>Renal&&arm==(Retro?0:3);
    void StandbyPort(int i){
        var p=ArmPort(i);ControlHousing(p+V(0,.277f,-.04f),i,false);
        ArmSocket(p,i,false,false);
        PrintedTag(p-V(0,0,.079f),"备用",.167f,Slate);
    }
}
