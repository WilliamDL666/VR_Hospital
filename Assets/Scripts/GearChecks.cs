using System;
using System.Linq;
using System.Collections;
using UnityEngine;

public sealed partial class NursingLab {
    IEnumerator CheckVisionEquipment(){
        void Check(bool ok,string name){if(!ok)throw new Exception("Vision check "+name);}
        Begin("C","C03");
        void Aim(Vector3 eye,Vector3 target){player.Place(eye,target);ui.Clear();}
        IEnumerator Shot(string name,Vector3 eye,Vector3 target){
            Aim(eye,target);yield return null;yield return Capture(name);
        }
        yield return Shot("room-console",V(-1.085f,0,-2.8f),V(-3.68f,1.139f,-.302f));
        yield return Shot("room-carts",V(-1.48f,0,-3.12f),V(-4.015f,.93f,-3.252f));
        yield return Shot("room-mobile",V(1.924f,0,-2.813f),V(4.17f,1.07f,-.72f));
        yield return Shot("room-stand",V(.465f,0,-4.26f),V(3.26f,.91f,-5.27f));
        yield return Shot("room-bay",V(1.191f,0,-4.17f),V(.724f,1.416f,-.222f));
        yield return Shot("tower-off",WireStand,WireFocus);
        Rebuild();
        Check(!FeedReady&&tower.mask==0&&CanStand(WireStand),"startup");
        void InView(Spot target){
            Vector3 uv=player.eye.WorldToViewportPoint(target.pos);
            Check(uv.z>0&&uv.x>.04f&&uv.x<.96f&&uv.y>.105f&&uv.y<.854f,"camera "+target.name);
            Check(CanOperate(target)&&Intersect(new Ray(player.position,(target.pos-player.position).normalized),out _)==target,"access "+target.name);
            Check(!dwellSeconds.ContainsKey(target),"click "+target.name);
        }
        for(int i=0;i<LeadCount;i++){
            Check(index==i&&step==0&&!FeedReady,"order "+i);
            Check(targets.Count(t=>t.name.StartsWith("拿取"))==LeadCount-i,"available "+i);
            Check(Best.pos==RestPoint(i)&&Best.pos.x>EnergyFace.x+.35f,"right-hand lead "+i);
            InView(Best);
            var labelEdge=Best.pos+LeadCaptionOffset+V(.106f,0,0);
            Check(Intersect(new Ray(player.position,(labelEdge-player.position).normalized),out _)==Best,"caption "+i);
            Best.use();
            var old=Best;
            Check(carrying==i&&step==1&&old.pos==JackPoint(i),"grab "+i);
            InView(old);
            targets.First(t=>t.name.StartsWith("插入 ")&&!t.goal).use();
            Check(carrying==i&&step==1&&!FeedReady&&tower.mask==(1<<i)-1,"mismatch "+i);
            targets.First(t=>t.name.StartsWith("备用口 ")).use();
            Check(carrying==i&&step==1&&tower.mask==(1<<i)-1,"auxiliary "+i);
            returnPoint.use();old.use();
            Check(carrying<0&&step==0&&index==i&&tower.mask==(1<<i)-1,"return and stale socket "+i);
            Best.use();Best.use();
            Check(carrying<0&&tower.mask==(1<<(i+1))-1,"connected "+i);
            var seated=cableBoards[0].Find("vi9Plug"+i);
            Check(seated&&Vector3.Distance(seated.position,JackPoint(i)-V(0,0,PlugOrigin))<.0001f&&Quaternion.Angle(seated.rotation,DockTilt)<.1f,"seated "+i);
            if(i<4)Check(!FeedReady&&index==i+1&&step==0,"early feed or extra step "+i);
            yield return null;
        }
        Check(FeedReady&&index==4&&step==3,"monitor");
        InView(Best);
        int keys=visionKeys.Count;Check(keys==35,"panel control count "+keys);
        foreach(var key in visionKeys){
            var hit=Intersect(new Ray(key.location-Vector3.forward*.24f,Vector3.forward),out _);
            Check(hit!=null&&hit.pos==key.location,"panel ray "+key.key);
        }
        foreach(int key in new[]{0,3}){
            var pos=visionKeys.First(x=>x.key==key).location;
            targets.First(x=>x.pos==pos).use();
            Check(!FeedReady&&step==3&&index==4,"power off");
            Best.use();Check(FeedReady,"power restored");
        }
        yield return Shot("tower-on",WireStand,WireFocus);
        yield return Shot("tower-panels",V(3.618f,0,.218f),V(3.685f,1.1f,1.01f));
        yield return Shot("tower-wiring",V(3.66f,0,-.366f),V(3.708f,1.264f,1.012f));
        Best.use();Check(page==Page.Summary,"monitor acceptance");
        Begin("C","C03");Check(!FeedReady&&tower.mask==0&&!WiredRoom,"new attempt");
        Debug.Log("CASE WIRING PASS channels=5 wrong=10 clicks=10 controls="+keys+" cancel, stale, blackout, restart, monitor, retake");
        Home();yield return null;
    }

    // Short in-engine highlights. Each cut below selects a saved training state.
    IEnumerator GearPreview(){
        yield return null;
        Begin("S");for(int k=0;k<7;k++)NextPrep();
        ChoosePending(Operation.RightAbdominal);
        yield return Frames(50);
        Begin("S","S04",Operation.RightAbdominal);
        for(int j=0;j<9;j++)Best.use();
        Approach();yield return Frames(20);yield return DemoAction(13);
        Approach();yield return Frames(29);yield return DemoAction(24);
        for(int k=0;k<4;k++)Best.use();
        photoMode=true;ui.Clear();player.Place(V(-.243f,0,-1.98f),V(0,1.502f,-.59f));yield return Frames(43);photoMode=false;
        for(int k=0;k<4;k++)Best.use();
        for(int j=0;j<3;j++){
            Best.use();Best.use();Approach();yield return Frames(9);yield return DemoAction(7);
        }
        photoMode=true;ui.Clear();player.Place(V(-.34f,0,-1.993f),V(0,1.502f,-.548f));yield return Frames(52);photoMode=false;
        for(int j=0;j<3;j++)Best.use();
        Approach();yield return Frames(23);yield return DemoAction(13);Approach();yield return DemoAction(9);
        Begin("C","C03");photoMode=true;ui.Clear();
        player.Place(WireStand,WireFocus);yield return Frames(45);photoMode=false;Rebuild();
        for(int j=0;j<LeadCount;j++){
            yield return Frames(10);yield return DemoAction(9);
            yield return Frames(14);yield return DemoAction(11);
        }
        photoMode=true;ui.Clear();player.Place(WireStand,WireFocus);yield return Frames(44);
        player.Place(V(3.618f,0,.19f),V(3.685f,1.101f,1.01f));yield return Frames(51);photoMode=false;
        Begin("C","C04",Operation.RightAbdominal);
        for(int j=0;j<2;j++){Best.use();yield return Frames(33);ui.TestChoice(Task.answer[0]);yield return Frames(12);Best.use();}
        Best.use();Best.use();Best.use();Approach();yield return Frames(34);
        for(int i=0;i<3;i++){MovePad(RightPad);yield return Frames(7);}
        for(int i=0;i<4;i++){MovePad(DownPad);yield return Frames(7);}
        yield return Frames(29);yield return DemoAction(14);
        Approach();yield return Frames(24);yield return DemoAction(26);
    }
}
