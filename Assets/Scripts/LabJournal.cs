using System;
using System.Collections.Generic;
using System.Linq;
using System.IO;
using UnityEngine;
using static PanelUI;

public sealed partial class NursingLab {
    bool exam,identificationFirst;
    float pauseStamp;
    int reviewPage;
    bool flagsOnly;
    [Serializable] class Entry {
        public string time,task,description;
        public float loss;
        public bool flag;
    }
    [Serializable] class Session {
        public string title,stamp,mode,version,procedure;
        public List<Entry> entries=new List<Entry>();
        public string[] scores;
    }
    Session journal,opened;
    string HistoryPath=>Path.Combine(Application.persistentDataPath,"LocalSessions");
    string TimeUsed(){
        int t=Mathf.Max(0,(int)(Time.unscaledTime-started));
        return (t/60).ToString("00")+":"+(t%60).ToString("00");
    }
    void LogStep(string text)=>Record(text,false,0);
    void LogFlag(string text,float loss)=>Record(text,true,loss);
    void Record(string text,bool flag,float loss){
        if(journal==null)return;
        if(journal.entries.Count>=3000)journal.entries.RemoveRange(0,250);
        journal.entries.Add(new Entry{task=Task?.id??"入区",time=TimeUsed(),description=text,flag=flag,loss=loss});
    }
    string CurrentMode=>exam?"模拟考核":only!=""?"专项练习":"引导培训";
    void StartJournal(){
        journal=new Session{mode=CurrentMode,version="08 · 双术式模拟规则",stamp=DateTime.Now.ToString("yyyy-MM-dd HH:mm")};
        LogStep(Job+"  /  "+CurrentMode+"    "+(only!=""?only:role=="S"&&identificationFirst?"识别优先":"全流程"));
    }
    bool saved;
    void CommitJournal(){
        journal.title=CaseLabel+"    /    "+outcome;
        journal.scores=points.Select(kv=>kv.Key+"  "+kv.Value.ToString("0.#")).ToArray();
        saved=false;if(dry)return;
        try{
            Directory.CreateDirectory(HistoryPath);
            string dest=Path.Combine(HistoryPath,DateTime.Now.ToString("yyyyMMdd-HHmmss-ffff")+".json");
            File.WriteAllText(dest+".part",JsonUtility.ToJson(journal,true));File.Move(dest+".part",dest);
            saved=true;
            PlayerPrefs.SetString("last",CurrentMode+"   "+ShortCase+"   "+outcome);PlayerPrefs.Save();
        }catch(Exception ex){Debug.LogWarning("Cannot save local journal "+ex.Message);}
    }
    int historyPage;
    void History(int number){
        Base(Page.History);
        ui.Round(115,110,1050,486,Ice);
        ui.Label("本地记录",156,129,430,63,34,Ink,true);
        ui.Label("按结束时间排列     /     选择一场查看操作",550,147,569,37,18,Green,true,TextAnchor.MiddleRight);
        var names=Array.Empty<string>();
        try{if(Directory.Exists(HistoryPath))names=Directory.GetFiles(HistoryPath,"*.json").OrderByDescending(n=>n).ToArray();}
        catch(Exception ex){Debug.LogWarning(ex.Message);}
        int pages=Math.Max(1,(names.Length+5)/6);historyPage=number=Mathf.Clamp(number,0,pages-1);
        if(names.Length==0)ui.Label("完成培训、专项练习或模拟考核后，可在这里复盘。",155,305,971,66,24,Ink,false,Mid);
        for(int j=0;j<6&&6*number+j<names.Length;j++){
            try{
                var item=JsonUtility.FromJson<Session>(File.ReadAllText(names[6*number+j]));
                if(item?.entries==null||item.scores==null)continue;
                ui.Button(item.stamp+"        "+item.mode+"        "+item.title+"          异常 "+item.entries.Count(e=>e.flag),
                  155,205+j*61,969,50,()=>Review(item,0,false),White,21);
            }catch(Exception ex){Debug.LogWarning(ex.Message);}
        }
        if(number>0)ui.Button("上一页",133,620,165,53,()=>History(number-1));
        if(number+1<pages)ui.Button("下一页",981,620,165,53,()=>History(number+1));
        ui.Button("返回首页",450,619,380,54,Home,Green);
        ui.CursorMark();
    }
    void Review(Session item,int number,bool flags){
        opened=item;flagsOnly=flags;
        Base(Page.Review);
        ui.Round(62,99,1156,497,Ice);
        ui.Label(item.mode+"    /    "+item.title,90,110,690,48,26,Ink,true);
        ui.Label(item.scores==null?"本次操作记录":string.Join("      ",item.scores),92,162,894,29,17,Green,true);
        ui.Button(flags?"全部操作":"只看异常",975,124,204,49,()=>Review(item,0,!flags),Green,20);
        var rows=flags?item.entries.Where(e=>e.flag).ToList():item.entries;
        int pages=Math.Max(1,(rows.Count+7)/8);
        reviewPage=number=Mathf.Clamp(number,0,pages-1);
        if(rows.Count==0)ui.Label("本次没有记录到异常操作",145,335,990,49,24,Ink,true,Mid);
        for(int j=0;j<8&&8*number+j<rows.Count;j++){
            var e=rows[8*number+j];float y=201+j*47;
            ui.Round(93,y,1095,43,e.flag?0xFFE9D3:White);
            ui.Label(e.time+"    "+e.task,111,y,207,43,17,Green,true);
            ui.Label(e.description,326,y,715,43,18,Ink);
            ui.Label(e.loss>0?"−"+e.loss.ToString("0.##")+" 分":e.flag?"已记录":"",1046,y,127,43,17,0x914112,true,TextAnchor.MiddleRight);
        }
        ui.Button("上一页",92,618,176,52,()=>Review(item,number-1,flags));
        ui.Label((number+1)+" / "+pages,273,620,104,46,20,White,true,Mid);
        ui.Button("下一页",382,618,176,52,()=>Review(item,number+1,flags));
        ui.Button("本地记录",732,618,202,52,()=>History(historyPage));
        ui.Button("返回首页",952,618,231,52,Home,Green);
        ui.CursorMark();
    }
    void ArrangeTasks(){
        if(role!="S")return;
        if(identificationFirst&&only=="")tasks=tasks.OrderBy(t=>t.m=="S02"?0:t.m=="S01"?1:2).ToArray();
        var random=dry?new System.Random(3):new System.Random(Guid.NewGuid().GetHashCode());
        var quiz=tasks.Where(t=>t.m=="S02").OrderBy(t=>random.Next()).ToArray();
        int next=0;
        for(int j=0;j<tasks.Length;j++)if(tasks[j].m=="S02"){
            var v=quiz[next++];var t=JsonUtility.FromJson<TaskData>(JsonUtility.ToJson(v));
            var order=Enumerable.Range(0,v.opts.Length).OrderBy(i=>random.Next()).ToArray();
            t.opts=order.Select(i=>v.opts[i]).ToArray();t.answer=new[]{Array.IndexOf(order,v.answer[0])};tasks[j]=t;
        }
    }
}
