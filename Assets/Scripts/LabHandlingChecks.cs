using System;
using System.Linq;
using UnityEngine;

public sealed partial class NursingLab {
    // Negative paths exercise the same registered callbacks as gameplay.
    void CheckHandlingErrors(){
        if(!dry)throw new InvalidOperationException("Only available during lab regression");
        void Require(bool condition,string message){
            if(!condition)throw new InvalidOperationException("Handling regression: "+message);
        }
        Begin("S","S02");
        var question=Task;
        Best.use();
        ui.TestChoice((question.answer[0]+1)%question.opts.Length);
        Require(Task==question&&step==2&&Best!=null&&points["S02"]==0,"identification must wait for return");
        var stale=Best;
        Best.use();
        stale.use();
        Require(Task!=question&&index==1&&misses==1&&points["S02"]==0,"wrong answer, stale or duplicate return");

        Begin("S","S03");
        targets.First(t=>!t.goal).use();
        Require(index==0&&carrying<0&&misses==1,"wrong drape pack");
        Best.use();Best.use();
        targets.First(t=>t.name=="1 号操作点").use();
        Require(index==0&&part==0&&misses==2,"drape socket before activation");
        Best.use();
        targets.First(t=>t.name=="2 号操作点").use();
        Require(index==0&&part==1&&misses==3,"wrong drape socket");
        Best.use();
        Require(index==1,"drape retry");

        Begin("S","S04");
        Best.use();
        var oldChoice=Best;
        returnPoint.use();
        oldChoice.use();
        Require(carrying<0&&part==0&&step==0&&index==0,"cancel leaked assembly placement");
        Best.use();
        targets.First(t=>t.name=="2 号卡槽").use();
        Require(carrying==0&&misses==1&&part==0,"incorrect slot lost component");
        Best.use();Pause();Resume();
        Require(part==1&&step==0&&carrying<0&&dwellSeconds.ContainsKey(Best),"unlocked assembly lost during pause");
        var latch=Best;
        latch.use();latch.use();
        Require(step==1&&part==0&&index==0,"duplicate latch");
        Begin("S","S05");
        Best.use();
        Require(step==1&&carrying==0,"old instrument not held");
        returnPoint.use();
        Require(step==0&&carrying<0,"old instrument not restored");
        Best.use();Best.use();
        Require(step==2&&index==0&&carrying<0,"replacement only after disposal");
        Best.use();Best.use();Best.use();
        Require(index==1&&Task.kind=="multi","exchange commit");
        Best.use();
        ui.TestChoice(0);ui.TestChoice(Task.opts.Length);
        Require(index==1&&part==0&&step==2,"multiselect answer scored before hand-off");
        Best.use();Best.use();
        Require(index==2&&misses==1,"multiselect hand-off changed submitted selection");

        Begin("C","C03");
        Best.use();
        targets.First(t=>t.name.StartsWith("插入 ")&&!t.goal).use();
        Require(carrying==0&&step==1&&index==0&&misses==1&&tower.mask==0,"mismatched cable");
        var oldJack=Best;
        returnPoint.use();oldJack.use();
        Require(carrying<0&&step==0&&index==0&&points["C03"]==0&&tower.mask==0,"cancelled cable");
        Best.use();Best.use();
        Require(index==1&&points["C03"]==3&&tower.mask==1&&!FeedReady,"cable correction erased penalty");
        Begin("C","C04");
        Best.use();ui.TestChoice(Task.answer[0]);Best.use();
        Best.use();ui.TestChoice(Task.answer[0]);Best.use();
        Best.use();
        targets.First(t=>!t.goal).use();
        Require(IsPushing&&misses==1,"wrong parking site");
        Best.use();
        Require(Task.kind=="park"&&step==2,"park completed before brake");
        Best.use();
        Require(Task.kind=="laser"&&dwellSeconds[Best]==.6f,"dual alignment missing");
        Home();
        Debug.Log("LAB HANDLING PASS identification, drape sequence, assembly undo/lock, old device return, hand-off, direct socket wiring, parking/brake");
    }
}

