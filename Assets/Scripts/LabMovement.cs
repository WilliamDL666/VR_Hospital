using System;
using System.Collections.Generic;
using UnityEngine;
using static UnityEngine.Mathf;
using static LabAssets;

public sealed partial class NursingLab {
    FirstPersonHands gloves;
    ContactLight contact;
    RoomProbe probe;
    Transform[] doors=new Transform[2];
    Transform beam,storedShoes,staffCard;
    float stride,speed,impact,armReach,actionClock,actionTime,act,stepTime,handEffort;
    bool pickedUp,passing,hasParcel;
    Vector3 toPos;
    Spot active;
    string moveName;
    bool IsMoving=>active!=null;
    bool HighDetail=>contact&&contact.enabled;
    AudioClip[] clips;
    bool oldShow;
    Vector3 gaitVelocity;
    const float ReachPoint=.47f;
    float Delta=>recording?1f/30:Min(.047f,Time.unscaledDeltaTime);
    void MotionSetup(){
        contact=player.eye.gameObject.AddComponent<ContactLight>();
        if(!player.vr)player.eye.gameObject.AddComponent<ClinicReflection>();
        contact.enabled=!player.vr&&PlayerPrefs.GetInt("desk.contact",1)!=0;
        probe=gameObject.AddComponent<RoomProbe>();probe.eye=player.eye;
        gloves=player.vr?null:new FirstPersonHands(player,assets);
        clips=new AudioClip[6];
        // Short offline foley with different envelopes for a step, textile, latch, motor, scan and tray.
        var random=new System.Random(8);
        for(int j=0;j<clips.Length;j++){
            int hz=24000,n=(int)(hz*new[]{.19f,.34f,.14f,.69f,.23f,.26f}[j]);
            var x=new float[n];float high=0,low=0;
            for(int i=0;i<n;i++){
                float t=i/(float)hz,u=i/(float)n,raw=(float)random.NextDouble()*2-1;
                low+=.066f*(raw-low);high+=.45f*(raw-high);
                float a=Min(1,t*340)*Min(1,(1-u)*10),v=0;
                switch(j){
                case 0:v=(Sin(2*PI*t*(96-90*t))*.25f+low+high*.08f)*Exp(-t*23);break;
                case 1:v=(high-low)*.28f*Sin(PI*u)*(.58f+.4f*Cos(32*t));break;
                case 2:v=(high*.6f+Sin(2*PI*1120*t)*.13f+Sin(2*PI*670*t)*.17f)*Exp(-t*56);break;
                case 3:v=(low*.44f+Sin(2*PI*(125+34*t)*t)*.031f)*Sin(PI*u);break;
                case 4:v=Sin(2*PI*t*(t<.095f?740:988))*.175f*Exp(-(t%.095f)*14);break;
                case 5:v=(low*.85f+Sin(t*2200f)*.21f+Sin(t*3621f)*.087f)*Exp(-28*t);break;
                }
                x[i]=a*v;
            }
            var clip=AudioClip.Create("Foley "+j,n,1,hz,false);clip.SetData(x,0);clips[j]=clip;
        }
    }
    void Sound(int i,float volume=1){if(!dry&&!muted&&clips!=null)sound.PlayOneShot(clips[i],volume);}
    void ResetMotion(){
        CancelWalk();dragSample=false;
        ResetBoard();
        active=null;armReach=act=impact=handEffort=speed=0;gaitVelocity=default;travel=false;
        if(gloves!=null)gloves.Show(false);
    }
    float Ease(float f)=>SmoothStep(0,1,Clamp01(f));
    bool CanOperate(Spot target)=>target!=null&&targets.Contains(target)&&page==Page.Work&&Dist(player.position,target.pos)<=target.range
        &&(area!="entry"||!HiddenByWall(player.position,target.pos));
    void StartAction(Spot target){
        if(!CanOperate(target)||IsMoving||busy)return;
        if((target.pos-player.position).sqrMagnitude<.045f){Pop("过于靠近，请退后一步",true);return;}
        CancelWalk();
        active=target;pickedUp=false;actionClock=0;
        moveName=prep<8?new[]{"scan","slippers","store","cross","clothes","door","dress","enter"}[prep]:Task.kind;
        passing=moveName=="cross";hasParcel=carried;toPos=target.pos;
        travel=false;gaitVelocity=Vector3.zero;
        actionTime=moveName=="store"&&!placedPair?.87f:passing?.8f:moveName=="scan"?.77f:moveName=="dress"?.74f:moveName=="door"||moveName=="enter"?.46f:moveName=="cart"?.41f:moveName=="drape"?(part==1?.95f:.58f):moveName=="wire"?.9f:moveName=="calibrate"||moveName=="hold"?.76f:Code=="S04"||moveName=="exchange"?(part==1?.91f:1.12f):.51f;
        TrackFit(target);
        if(moveName=="scan"){
            Sound(4);
            if(target.pos.x<0){
                staffCard=Node("门禁卡",stations);
                assets.Shape(staffCard,default,V(.091f,.061f,.004f),PanelUI.White);
                assets.Shape(staffCard,V(0,.014f,-.0025f),V(.091f,.012f,.001f),PanelUI.Green);
                for(int k=0;k<9;k++)assets.Shape(staffCard,V(.005f*k-.02f,-.01f,-.0025f),V(.002f,.011f,.001f),PanelUI.Ink);
            }
        }
        if(moveName=="dress"||moveName=="clothes"||moveName=="drape"||passing)Sound(1);
        if(moveName=="door"||moveName=="scan")Sound(3);
        if(passing){fromFeet=Flat(player.position);fromFace=player.eye.transform.forward;}
    }
    Vector3 fromFeet,fromFace;
    void AdvanceAction(float elapsed){
        var target=active;if(target==null)return;
        actionClock+=elapsed;
        act=Clamp01(actionClock/actionTime);
        bool late=moveName=="cross"||moveName=="door"||moveName=="dress"||moveName=="enter"||moveName=="scan";
        if(passing&&!player.vr){
            float x=Ease((act-.18f)/.8f);
            var foot=Vector3.Lerp(fromFeet,V(-.51f,0,.49f),x);
            foot.y=.155f*Sin(x*PI)-.11f*Sin(PI*Clamp01(act/.38f));
            var aim=Vector3.Slerp(fromFace,V(-.12f,-.1f,1),x).normalized;
            player.Place(foot,foot+V(0,1.62f,0)+aim);
        }
        if(moveName=="scan"){
            for(int i=0;i<2;i++)if(doors[i])doors[i].localPosition=V((i==0?-1:1)*Ease((act-.26f)/.74f)*.98f,0,.244f*Ease(act/.32f));
        }
        if(staffCard&&moveName=="scan"){
            Transform eye=player.eye.transform;
            var from=player.vr?player.hands[player.hand].position:eye.TransformPoint(V(.091f,-.101f,.321f));
            staffCard.SetPositionAndRotation(Vector3.Lerp(from,toPos+V(0,0,-.043f),Ease(Mathf.Sin(act*PI))),Quaternion.Slerp(eye.rotation,Quaternion.identity,act));
        }
        armReach=(moveName=="scan"&&!staffCard?0:late?Sin(act*PI):act<ReachPoint?Ease(act/ReachPoint):1-Ease((act-ReachPoint)/(1-ReachPoint)));
        if(!pickedUp)AnimateFitting(target,armReach);
        if((moveName=="hold"||moveName=="calibrate")&&pressedOptic&&!pickedUp&&target.goal){
            var key=pressedOptic.localPosition;key.z=-.118f+.006f*armReach;pressedOptic.localPosition=key;
        }
        if(moveName=="motion"){
            int b=Clamp(RoundToInt((target.pos.x-1.67f)/.36f)+1,0,2);
            var button=controlButtons[b];
            if(button)button.position=target.pos+V(0,0,-.064f+.009f*armReach);
        }
        if(!pickedUp&&act>=(late?1f:ReachPoint)){
            pickedUp=true;
            if(!late)Sound(hasParcel?5:moveName=="wire"||moveName=="hold"?2:1,.74f);
            if(passing)Sound(0);
            if(targets.Contains(target)&&page==Page.Work){
                if(!hasParcel)holder=player.hand;
                LogStep(target.name);
                target.use();
            }
            if(active!=target)return;
        }
        if(moveName=="store"&&pickedUp&&prep==2&&placedPair&&storedShoes){
            float k=Ease((act-ReachPoint)/(1-ReachPoint));
            var home=V(-2.62f,1.104f,-2.615f);
            storedShoes.localPosition=V(-.49f,.618f-.599f*Ease((k-.53f)/.47f)+.092f*Sin(k*PI),-.302f+.497f*Ease(k*1.45f))-home;
        }
        if(act>=1){
            active=null;armReach=act=0;impact=.88f;
        }
    }
    bool travel;
    float pathTime,pathLength,pathDuration;
    Vector3 startLook,endLook;
    readonly List<Vector3> path=new List<Vector3>(32);
    bool CanTravel(Vector3 a,Vector3 b,float spacing=.074f){
        int n=CeilToInt(Vector3.Distance(a,b)/spacing);
        for(int i=1;i<=n;i++)if(!CanStand(Vector3.Lerp(a,b,i/(float)n)))return false;
        return true;
    }
    void StartTravel(Vector3 dest,Vector3 look,bool justTurn){
        CancelWalk();
        var p=Flat(player.position);
        path.Clear();path.Add(p);
        if(!justTurn&&!CanTravel(p,dest)){
            const int w=69,h=65;
            const float gap=.137f;
            var q=new Queue<int>();
            int[] seen=new int[w*h];
            Vector3 Cell(int i)=>V((i%w-34)*gap,0,(i/w-43)*gap);
            int seed=Clamp(RoundToInt(p.x/gap)+34,0,w-1)+w*Clamp(RoundToInt(p.z/gap)+43,0,h-1);
            q.Enqueue(seed);seen[seed]=-1;
            int finish=-1;
            int[] d={1,-1,w,-w,1+w,1-w,-1+w,-1-w};
            while(q.Count>0){
                int k=q.Dequeue();var pos=Cell(k);
                if(Dist(pos,dest)<.22f&&CanTravel(pos,dest)){finish=k;break;}
                foreach(int delta in d){
                    int l=k+delta;
                    if(l<0||l>=w*h||seen[l]!=0||Abs(k%w-l%w)>1||!CanStand(Cell(l)))continue;
                    if(!CanTravel(pos,Cell(l)))continue;
                    q.Enqueue(l);seen[l]=k+1;
                }
            }
            if(finish<0){Pop("请用 WASD 走近，再按 R 对准");return;}
            List<Vector3> route=new List<Vector3>();
            for(int k=finish;k!=seed;k=seen[k]-1)route.Add(Cell(k));
            for(int k=route.Count-1;k>=0;){
                int end=0;
                while(end<k&&!CanTravel(path[path.Count-1],route[end]))end++;
                path.Add(route[end]);k=end-1;
            }
        }
        path.Add(dest);
        pathTime=pathLength=0;
        for(int i=1;i<path.Count;i++)pathLength+=Dist(path[i-1],path[i]);
        startLook=player.eye.transform.forward;
        endLook=(look-dest-V(0,1.62f,0)).normalized;
        pathDuration=justTurn?.32f:Clamp(.24f+pathLength*.225f,.36f,2.37f);
        if(!justTurn&&IsPushing)pathDuration=Max(pathDuration,pathLength*.8f);
        travel=true;gaitVelocity=default;
    }
    void Glide(){
        pathTime+=Delta;float t=Clamp01(pathTime/pathDuration);
        float k=Ease(t),remain=k*pathLength;Vector3 pos=path[0];
        for(int j=1;j<path.Count;j++){
            float length=Dist(path[j-1],path[j]);
            if(remain>length){remain-=length;pos=path[j];continue;}
            pos=Vector3.Lerp(path[j-1],path[j],remain/Max(length,.0001f));break;
        }
        var look=Vector3.Slerp(startLook,endLook,Ease(t*1.26f));
        player.Place(pos,pos+V(0,1.62f,0)+look);
        speed=Clamp01(pathLength*1.6f)*Sin(PI*t);
        if(t>=1){travel=false;player.Place(path[path.Count-1],path[path.Count-1]+V(0,1.62f,0)+endLook);}
    }
    void MoveDesktop(){
        if(CheckWalk())return;
        if(travel&&(player.move.sqrMagnitude>.01f||LabInput.GetMouseButton(1)||player.down||player.back))travel=false;
        if(travel){Glide();return;}
        var f=Flat(player.eye.transform.forward).normalized;
        var mv=Vector2.ClampMagnitude(player.move,1);
        var vel=(f*mv.y+Vector3.Cross(Vector3.up,f)*mv.x)*Pace;
        gaitVelocity=Vector3.MoveTowards(gaitVelocity,vel,(mv.sqrMagnitude>.01f?16f:22f)*Delta);
        var delta=gaitVelocity*Delta;
        var rig=player.rig;
        var dx=V(delta.x,0,0);var dz=V(0,0,delta.z);
        if(CanStand(player.position+dx))rig.position+=dx;else gaitVelocity.x=0;
        if(CanStand(player.position+dz))rig.position+=dz;else gaitVelocity.z=0;
        speed=MoveTowards(speed,Clamp01(gaitVelocity.magnitude*.433f),Delta*7);
    }
    Vector3 IdleWave=>V(.015f*Sin(stride)*speed,.007f*Cos(stride*2)*speed+.0025f*Sin(Time.time*2.7f),0);
    bool TwoHands=>prep==2||prep==5||IsStock||Task?.kind=="drape"||Task?.kind=="assembly"||Task?.kind=="park"&&step==1;
    void CarryAtHand(){
        if(!carried)return;
        var head=player.eye.transform;
        var p=TwoHands?V(0,prep==2?-.12f:-.126f,.452f):V(.124f,-.108f,.452f);
        // Full batches sit below the projected reader / tray, including four stacked packs.
        if(IsStock)p=V(-.052f,-.171f-.009f*Min(4,amount),.492f);
        if(PortPhase)p=V(.065f,-.137f,.414f);
        if(Task?.kind=="wire")p=wireLensOpen?V(.144f,-.090f,.454f):V(.225f,-.113f,.436f);
        if(Task?.kind=="scope")p=V(.035f,-.118f,.482f);
        if(Task?.kind=="mount"||Task?.kind=="exchange")p=V(.049f,-.107f,.466f);
        var hand=head.TransformPoint(p+IdleWave*.72f);
        var rot=head.rotation*Quaternion.Euler(-9,TwoHands?-4:15,-1.8f+Sin(stride)*speed);
        if(IsMoving&&(hasParcel&&!pickedUp||!hasParcel&&pickedUp)){
            float q=armReach;
            hand=Vector3.Lerp(hand,toPos,q)+Vector3.up*.058f*Sin(q*PI);
            if(Task?.kind=="wire"&&hasParcel&&carriedLead){
                var facing=Quaternion.Euler(0,180,0)*Quaternion.Inverse(carriedLead.localRotation);
                rot=Quaternion.Slerp(rot,facing,Ease(q));
                hand-=V(0,0,.102f)*q;
            }else rot=Quaternion.Slerp(rot,Quaternion.Euler(0,player.heading,0),q);
        }
        if(IsMoving&&(hasParcel&&!pickedUp||!hasParcel&&pickedUp))AlignGrip(ref hand,ref rot,armReach);
        var local=head.InverseTransformPoint(hand);
        if(local.z<.26f)hand=head.TransformPoint(V(local.x,local.y,.26f));
        carried.SetPositionAndRotation(hand,rot);RunLead();
    }
    void LateUpdate(){
        DetailTick();
        if(!ready||(!player.vr&&gloves==null))return;
        bool show=page==Page.Work&&!player.vr&&(IsMoving||carried||IsPushing||Task?.kind=="laser"||handEffort>.02f||!IsStock&&area!="wards");
        if(show!=oldShow){oldShow=show;gloves.Show(show);}
        if(page!=Page.Work)return;
        if((IsMoving||travel||busy)&&Best!=null&&!exam){
            ui.SetTextPos(focusRing.rectTransform,Best.pos+Vector3.up*.06f);
            hover.text=IsMoving?active.name:travel?"前往    "+Best.name:"机械臂运动中";
        }
        if(show)gloves.Dress(prep>=7);
        impact=MoveTowards(impact,0,Delta*3.6f);
        if(readerLight)MoveScanLine();
        if(beam)beam.localPosition=V(0,.079f*Sin(Time.time*3.7f),0);
        if(speed>.03f&&!IsMoving){
            stride+=Delta*(5.85f+1.18f*speed);
            if(stepTime<=0){Sound(0,.47f*speed);stepTime=.434f;}
            stepTime-=Delta;
        }else stepTime=0;
        bool pushing=IsPushing;
        bool laserTask=Task?.kind=="laser";
        float target=carried||pushing?1f:0f;
        handEffort=MoveTowards(handEffort,target,Delta*8);
        if(carried)Follow();
        var head=player.eye.transform;
        if(pushing&&pushGrip){
            if(player.vr&&player.tracked[player.hand]){
                var h=player.hands[player.hand];
                pushGrip.SetPositionAndRotation(h.position+h.forward*.1f,Quaternion.Euler(0,head.eulerAngles.y,0));
            }else pushGrip.SetPositionAndRotation(head.TransformPoint(V(0,-.142f,.46f)+IdleWave),head.rotation);
        }
        if(!show){StaffMotion();return;}
        float time=Time.unscaledTime;
        for(int i=0;i<2;i++){
            int s=i==0?-1:1;
            bool use=i==1||TwoHands||passing||(moveName=="dress"||moveName=="slippers"||moveName=="clothes")&&IsMoving;
            float strength=use?handEffort:0,reach=use?armReach:0;
            var rest=V(s*.259f,-.232f,.279f)+V(0,Sin(time*2.63f+i)*.003f,.028f*speed*s*Sin(stride))+IdleWave;
            var rotation=Quaternion.Euler(-14-5*speed*s*Sin(stride),-24*s,-52*s);
            var contact=V(0,-.25f,.343f);
            float width=.109f;
            if(carried)contact=head.InverseTransformPoint(carried.position);
            if(TwoHands){
                width=prep==5?.14f:prep==2?.107f:IsStock?.119f:Task?.kind=="assembly"?(step==1?.006f:.037f):.073f;
                contact+=V(s*width+.044f*s,-.037f,-.092f);
            }else{
                contact+=Task?.kind=="wire"?V(.058f,-.048f,-.053f):
                    Task?.kind=="dock"||Task?.kind=="guard"?V(.059f,-.035f,-.057f):
                    LongTool(Task?.kind)?V(.119f,-.045f,-.061f):V(.101f,-.056f,-.071f);
            }
            if(pushing)contact=V(s*.186f,-.119f,.371f)+IdleWave;
            var holdRot=Quaternion.Euler(pushing?-8:-17,-s*(pushing?9:TwoHands?21:30),s*(TwoHands?-103:-79));
            var pos=Vector3.Lerp(rest,contact,strength);
            rotation=Quaternion.Slerp(rotation,holdRot,strength);
            if(reach>.001f){
                var d=head.InverseTransformPoint(toPos);
                Vector3 touch=d.normalized*Min(.515f,d.magnitude*.84f)+V(s*((TwoHands||moveName=="slippers"||moveName=="clothes")?.128f:.065f),-.056f,-.062f);
                touch.z=Max(.213f,touch.z);
                if(passing)touch=V(s*.226f,-.128f,.431f);
                if(moveName=="dress")touch=V(-s*.035f,.034f,.295f);
                if(strength>0)pos=Vector3.Lerp(rest,contact,strength*(1-reach));
                pos=Vector3.Lerp(pos,touch,reach)+V(0,.027f*Sin(reach*PI),0);
                rotation=Quaternion.Slerp(rotation,Quaternion.Euler(-13,-s*16,-s*54),reach);
            }
            if(laserTask){
                bool pressed=i==0?player.leftHeld:player.rightHeld;
                pos=V(.18f*s,-.154f,pressed?.422f:.384f);strength=pressed?.98f:.31f;
            }
            pos.y-=impact*.01f;
            float point=!hasParcel&&IsMoving&&(moveName=="motion"||moveName=="hold"||moveName=="calibrate"||moveName=="multi"||moveName=="door")?reach:0;
            float flex=Max(strength,reach*.69f)*(1-point);
            gloves.Pose(i,pos,rotation,pushing?strength:TwoHands?flex*.12f:flex,point,pushing?0:TwoHands?flex*.70f:0);
        }
        StaffMotion();
    }
}

