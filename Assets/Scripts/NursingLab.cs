/* DESIGN BRIEF
   第九版  按实拍校正器械、备物、影像台，替换人物、织物与室内光照。
   第八版  换装后按岗位选择病例，采用病例独立的任务、评分、近景与操作记录。
   第七版  设备近景、分步装配、模拟接口与可回退的实体操作。
   达芬奇手术护理实训。单人，洗手护士与巡回护士，入区后分岗位九模块。
   Unity 2022.3 Windows x64 横屏键鼠与 PICO 4 系列 OpenXR。引导培训、本地模拟考核与操作复盘。
   白灰青绿，现代临床实训视觉。Field Manual 主题，线形图标、薄荷色焦点、中文高分辨率无衬线，保留封面与语音。使用原作房间和角色，中文提示、语音和手柄反馈。
*/
using System;
using System.Collections;
using System.Collections.Generic;
using System.Linq;
using System.IO;
using UnityEngine;
using UnityEngine.UI;
using static PanelUI;
using static LabAssets;

public sealed partial class NursingLab:MonoBehaviour {
    enum Page {Home,Selection,Work,Pause,Summary,Help,Detail,History,Review,Tour,Procedure}
    Page page;
    LabAssets assets;Viewer player;PanelUI ui;AudioSource sound;AudioClip ding;
    bool muted,ready,dry,skipCue; float started;
    string role,only,area,objective,message,outcome;
    int prep,index,misses,step,carrying=-1,part,cartCount,pose=-1; float deducted,phaseStart,alertEnd;
    readonly Dictionary<string,float> points=new Dictionary<string,float>();
    readonly Dictionary<string,int> errors=new Dictionary<string,int>();
    readonly HashSet<int> selections=new HashSet<int>();
    TaskData[] tasks;
    TaskData Task=>prep<8||index>=tasks.Length?null:tasks[index];
    string Code=>Task?.m??"准备";
    string Job=>role=="S"?"洗手护士":"巡回护士";
    string Title=>Task==null?"入区准备":assets.course.modules.First(m=>m.id==Code).title;
    Transform room,stations,carried,robot,inspection;
    Transform[] arms=new Transform[4],fore=new Transform[4];
    Text guide,subnote,hover,heading,feedback;
    Image progress,focusRing;
    int pending;
    float holdTime,turnAngle;
    bool busy;
    readonly List<Spot> targets=new List<Spot>();
    class Spot {
        public string name; public Vector3 pos;public float radius,range;public Action use;public bool goal;
    }
    [RuntimeInitializeOnLoadMethod(RuntimeInitializeLoadType.AfterSceneLoad)]
    static void Init(){if(UnityEngine.SceneManagement.SceneManager.GetActiveScene().name.StartsWith("Hospital"))return;new GameObject("Nursing Lab").AddComponent<NursingLab>();}
    IEnumerator Start(){
        dry=Viewer.Arg("-labtest")||Viewer.Arg("-casetest")||Viewer.Arg("-guidetest");
        player=new Viewer(transform);yield return player.Connect();yield return null;
        assets=new LabAssets(transform);player.Hands(assets);
        ui=new PanelUI(player);
        sound=gameObject.AddComponent<AudioSource>();sound.spatialBlend=0;muted=PlayerPrefs.GetInt("quiet",0)==1;
        var sample=new float[4800];for(int i=0;i<sample.Length;i++)sample[i]=.09f*Mathf.Sin(i*.11f)*Mathf.Exp(-i/1300f);
        ding=AudioClip.Create("Signal",sample.Length,1,48000,false);ding.SetData(sample,0);
        MotionSetup();
        Application.onBeforeRender+=player.Snap;
        Home();ready=true;Debug.Log("LAB ready "+player.Mode);
        if(Viewer.Arg("-scene11"))StartCoroutine(ReviewScene11());else if(Viewer.Arg("-trisection"))StartCoroutine(TriChecks());
        else if(Viewer.Arg("-socketcheck"))StartCoroutine(SocketPlates10());
        else if(Viewer.Arg("-instruments")){Begin("S","S02");ShowInstrument(1,false,true);}
        else if(Viewer.Arg("-wiring"))Begin("C","C03");
        else if(Viewer.Arg("-plates9"))StartCoroutine(Plates9());else if(Viewer.Arg("-casetest"))StartCoroutine(CheckCases());else if(Viewer.Arg("-walktest"))StartCoroutine(CheckWalking());
        else if(Viewer.Arg("-walkthrough"))StartCoroutine(TourCheck());
        else if(Viewer.Arg("-showcase"))StartCoroutine(ShowGameplay());
        else if(Viewer.Arg("-profilelab"))StartCoroutine(MeasureFrames());
        else if(Viewer.Arg("-guidetest"))StartCoroutine(GuideCheckRun());
        else if(dry)StartCoroutine(CheckSession());
        else if(Viewer.Arg("-stockroom"))Begin("S","S01");
    }
    void OnDestroy(){CloseLens();ClosePendant();if(player!=null){Application.onBeforeRender-=player.Snap;player.Close();}}
    void Voice(int n){
        if(!exam&&!muted&&!dry&&!skipCue){sound.Stop();sound.PlayOneShot(Resources.Load<AudioClip>("cue"+n));}
    }
    void Pop(string text,bool bad=false){
        message=text;alertEnd=Time.unscaledTime+2;
        if(feedback)feedback.color=Tint(bad?Amber:Mint);
        if(!muted&&!dry)sound.PlayOneShot(ding);
        player.Vibrate();
    }
    void Error(string hint="位置不符，请重新对准"){
        misses++;float change=0;
        if(Task!=null){
            errors[Code]++;
            change=Mathf.Clamp(Task.penalty>0?Task.penalty:Mathf.Min(1,Task.points*.25f),0,Mathf.Max(0,Task.points-deducted));
            deducted+=change;
        }
        LogFlag(hint,change);
        Pop(hint,true);
    }
    static void ClearNode(ref Transform t){
        if(t){t.gameObject.SetActive(false);Destroy(t.gameObject);}t=null;
    }
    void ClearArea(){
        if(!player.vr){player.eye.fieldOfView=65;ui.Frame();}
        if(gloves!=null){gloves.Show(false);oldShow=false;}
        ResetMotion();ClearNode(ref stations);ClearNode(ref room);ClearNode(ref carried);targets.Clear();area=null;robot=inspection=null;
    }
    void Help(){
        Base(Page.Help);ui.Round(100,103,1080,484,Ice);ui.Label("操作说明",148,123,900,61,32,Ink,true);
        var rows=new[]{
         player.vr?"左摇杆移动，右摇杆分段转向，扳机或握把操作，B 暂停。培训中按 A 到站。":
            "左键点地行走，WASD 接管，右键转向。点物品走近，再点或按 E 操作。G 辅助到站，R 转向。",
         "清单内滚轮翻页，选品后按 1 至 9 调数量。B 收起清单。按住右键可在实物观察中平移。",
         player.vr?"对准车左侧读签器，再放到编号对应的托盘。车盘从左到右为 A、B、C。":"洗手护士引导备物可按两次空格，先取物再送车。手动时先读签，再放到对应托盘。",
         "退回时从对应车盘拿取，再送到原货位。中途撤销需要手动放回起点。",
         "选择核对，在读签器上清点。检查清单后再次操作读签器封车，无法撤回。",
         player.vr?"观察实物时左摇杆旋转、右摇杆上下缩放。考核没有辅助到站，结束后可复盘。":
            "V 收起或展开设备近景，I 观察，T 核对，X 归位，F 锁定视角，F1 提示，F2 光影。",
         "本地模拟成绩仅供练习。临床流程、备物数量与评分规则需院方核定。"
        };
        for(int i=0;i<rows.Length;i++)ui.Label(rows[i],150,190+53*i,980,46,20,i==6?Green:Ink,i==6);
        ui.Button("返回首页",466,613,348,55,Home,Green);ui.CursorMark();
    }
    void Resume(){leaving=false;if(page==Page.Pause)started+=Time.unscaledTime-pauseStamp;page=Page.Work;busy=false;skipCue=true;Rebuild();skipCue=false;}
    void Begin(string job,string module="",Operation preset=Operation.Prostate){
        if(module!="")exam=false;leaving=false;ClearArea();ResetStock();CaseReset();role=job;only=module;index=part=step=cartCount=misses=0;phaseStart=started=Time.unscaledTime;
        pose=-1;carrying=-1;deducted=holdTime=0;alertEnd=0;message=null;busy=false;pending=0;
        points.Clear();errors.Clear();selections.Clear();
        operation=module==""?Operation.Unassigned:preset;
        pendingOperation=Operation.Unassigned;caseShortcut=false;
        prep=module==""?0:8;SelectTasks();StartJournal();
        if(module!="")RecordCase();
        page=Page.Work;Rebuild();
        if(module!=""){if(module!="S01")Approach();}else Voice(1);
    }
    Image legendStrip,actionStrip,alertPanel,taskRibbon,centreAim;
    bool legend;
    void Hints(){
        bool visible=player.vr||legend||Task?.kind=="laser";
        legendStrip.gameObject.SetActive(visible);
        subnote.gameObject.SetActive(visible);
        var a=actionStrip.rectTransform.anchoredPosition;
        actionStrip.rectTransform.anchoredPosition=new Vector2(a.x,visible?-602:-649);
        StockHintLayout(visible);
    }
    RectTransform pointTip;
    void UpdateContact(Spot target,bool uiHit){
        if(player.vr||!pointTip)return;
        bool show=target!=null&&!uiHit&&!FloorWalking&&!IsMoving&&!busy;
        if(show!=pointTip.gameObject.activeSelf)pointTip.gameObject.SetActive(show);
        if(!show)return;
        var m=ui.pointer;
        pointTip.anchoredPosition=new Vector2(m.x-7,7-m.y);
        var ring=pointTip.GetChild(0).GetComponent<Image>();
        var tone=CanOperate(target)?Mint:Amber;
        ring.color=Tint(tone);
    }
    void Hud(){
        player.uniform=prep>=7;
        ui.Clear();
        var top=ui.Panel(17,10,1246,47,Night,.88f).transform;
        ui.Icon(role=="S"?Glyph.Scrub:Glyph.Coat,14,9,29,Mint,top);
        ui.Label(Job,52,0,110,46,19,White,true,TextAnchor.MiddleLeft,top);
        ui.Box(161,12,1,23,Muted,.34f,top);
        string[] ids=role=="S"?new[]{"S01","S02","S03","S04","S05"}:new[]{"C01","C02","C04","C03"};
        if(role=="S"&&identificationFirst){ids[0]="S02";ids[1]="S01";}
        if(role=="C"&&Code=="C04"&&Task.kind!="region"&&Task.kind!="side"){ids[2]="C03";ids[3]="C04";}
        float tab=630f/ids.Length;
        if(prep>=8){
            for(int j=0;j<ids.Length;j++){
                var id=ids[j];bool on=id==Code;float x=172+tab*j;
                var title=assets.course.modules.First(q=>q.id==id).title;
                ui.Label(title,x,0,tab,45,title.Length>6?15:17,on?White:Muted,on,Mid,top);
                if(on)ui.Round(x+tab*.19f,43,tab*.62f,4,Mint,1,top);
            }
        }else{
            ui.Label("入区准备",193,0,121,45,17,White,true,Mid,top);
            ui.Round(200,43,105,4,Mint,1,top);
            ui.Label("门禁    /    换鞋    /    领取消毒衣    /    更衣",327,0,456,45,16,Muted,false,Mid,top);
        }
        ui.Round(836,7,113,33,exam?0x6F4832:0x1B625F,.87f,top,17);
        ui.Label(exam?"模拟考核":"引导培训",836,7,113,33,16,White,true,Mid,top);
        var stop=ui.Tile(1130,12,125,42,Pause,Night,0,true);
        ui.Icon(Glyph.Pause,9,9,24,Mint,stop);
        ui.Label(player.vr?"暂停   B":"暂停   Esc",36,0,83,41,15,White,false,Mid,stop);
        if(!player.vr){
            ui.Tile(990,12,128,42,()=>{legend=!legend;Hints();},Night,0,true);
            ui.Tag("F1",1000,21,32,Ice);
            ui.Label("操作提示",1042,12,75,41,15,White);
        }
        taskRibbon=ui.Panel(19,63,904,41,Night,.81f);
        heading=ui.Label("",14,1,323,38,14,Mint,false,TextAnchor.MiddleLeft,taskRibbon.transform);
        ui.Box(334,11,1,19,Muted,.37f,taskRibbon.transform);
        guide=ui.Label("",348,0,546,40,17,White,true,TextAnchor.MiddleLeft,taskRibbon.transform);
        actionStrip=ui.Panel(383,649,514,44,Night,.94f);
        ui.Icon(Glyph.Aim,14,9,26,Mint,actionStrip.transform);
        hover=ui.Label("",47,0,452,43,17,White,false,Mid,actionStrip.transform);
        alertPanel=ui.Panel(23,108,447,39,Night,.94f);
        feedback=ui.Label("",16,0,415,39,16,Mint,false,TextAnchor.MiddleLeft,alertPanel.transform);
        alertPanel.gameObject.SetActive(false);
        legendStrip=ui.Panel(181,659,918,37,Night,.94f);
        subnote=ui.Label("",191,659,898,37,16,Ice,false,Mid);
        progress=ui.Box(0,40,0,4,Mint,1,actionStrip.transform);
        focusRing=ui.Box(630,352,34,34,Ink,0);
        ui.Icon(Glyph.Focus,-2,-2,38,Night,focusRing.transform);
        ui.Icon(Glyph.Focus,0,0,34,Mint,focusRing.transform);
        if(!player.vr){
            centreAim=ui.Round(635,355,10,10,Night,.86f);ui.Round(2,2,6,6,White,1,centreAim.transform);
            pointTip=ui.Round(0,0,14,14,Night,.88f).rectTransform;
            ui.Round(2,2,10,10,Mint,1,pointTip);pointTip.gameObject.SetActive(false);
        }
        ui.CursorMark();
    }
    void Results(){
        if(page!=Page.Summary){
            string label=only!=""?only+" 专项":Job;
            outcome=label+"   "+points.Values.Sum().ToString("0.#")+" / "+MaxPoints()+" 分";
            CommitJournal();
            Debug.Log("LAB RESULT "+outcome+" mistakes "+misses);
        }
        Base(Page.Summary);ui.Round(161,124,958,472,Ice);ui.Label(exam?"考核完成":"训练完成",218,147,380,68,38,Ink,true);
        ui.Label(outcome,489,146,568,71,29,Green,true,TextAnchor.MiddleRight);
        int i=0;foreach(var m in assets.course.modules.Where(a=>points.ContainsKey(a.id))){
            float y=240+59*i++;ui.Round(214,y,852,51,White);ui.Label(m.id+"     "+m.title,235,y,410,51,22,Ink,true);
            ui.Label("错误  "+errors[m.id],660,y,152,51,18,Ink);
            ui.Label(points[m.id].ToString("0.#")+"  /  "+m.points,830,y,196,51,24,Green,true,TextAnchor.MiddleRight);
        }
        ui.Label(saved||dry?"操作记录保存在本机。成绩按模拟规则计算，未经院方核定。":"本机保存失败，请在本页查看成绩。",220,542,860,42,18,Ink);
        ui.Label(CaseLabel,218,206,800,31,17,Green,true);
        ui.Button("操作复盘",158,615,306,56,()=>Review(journal,0,false),Green);ui.Button(exam?"重新考核":"再次训练",485,615,306,56,()=>{if(only!="")SelectForModule(role,only);else Begin(role);});ui.Button("返回首页",812,615,306,56,Home);ui.CursorMark();
    }
    float MaxPoints()=>assets.course.modules.Where(a=>points.ContainsKey(a.id)).Sum(a=>a.points);
    void Finish(bool correct=true){
        var q=Task;
        KeepConnectedBoard();
        if(!correct){misses++;errors[q.m]++;LogFlag(q.prompt+"  ·  未通过",Mathf.Max(0,q.points-deducted));}
        LogStep("任务结算   "+(correct?Mathf.Max(0,q.points-deducted):0).ToString("0.##")+" / "+q.points.ToString("0.##")+" 分");
        points[q.m]+=correct?Mathf.Max(0,q.points-deducted):0;
        if(q.kind=="cart")ResetStock();index++;carrying=-1;step=part=cartCount=0;deducted=holdTime=0;selections.Clear();
        if(index==tasks.Length){ClearArea();Results();return;}
        bool next=Task.m!=q.m;Rebuild();
        Pop(exam?"操作已记录":!correct?"记录为未答对":next?q.m+"   已完成":"已确认",!exam&&!correct);
    }
    void OnApplicationFocus(bool active){if(!active&&ready&&!player.vr&&player.locked)player.SetLock(false);}
}


