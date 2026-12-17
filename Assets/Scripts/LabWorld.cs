using UnityEngine;
using UnityEngine.UI;
using System;
using System.Linq;
using static LabAssets;
using static PanelUI;

public sealed partial class NursingLab {
    static Vector3 V(float x,float y,float z)=>new Vector3(x,y,z);
    static Vector3 Flat(Vector3 v)=>new Vector3(v.x,0,v.z);
    Transform Piece(string name,Vector3 pos=default,float scale=1)=>assets.Piece(name,stations,pos,scale);
    Transform Block(Vector3 pos,Vector3 size,int c,PrimitiveType t=PrimitiveType.Cube)=>assets.Shape(stations,pos,size,c,t);
    bool recalling;
    int holder=1;
    Spot Best=>recalling&&returnPoint!=null?returnPoint:targets.Find(t=>t.goal);
    Spot Hint=>exam?null:Best;
    Spot returnPoint,pressedSpot;
    readonly System.Collections.Generic.Dictionary<Spot,float> dwellSeconds=new System.Collections.Generic.Dictionary<Spot,float>();
    void Add(string label,Vector3 p,Action use,bool goal=true,float radius=.18f,float reach=1.95f,float seconds=0){
        var s=new Spot{name=label,pos=p,goal=goal,radius=radius,range=reach};
        // A previous station's delayed press must never advance a new station.
        s.use=()=>{
            if(page!=Page.Work||busy||!targets.Contains(s))return;
            if(recalling&&returnPoint!=null&&s!=returnPoint){Pop("先把当前物品放回原位",true);return;}
            use();
        };
        targets.Add(s);
        if(seconds>0)dwellSeconds.Add(s,seconds);
    }
    void Area(string name){
        if(name==area)return;
        bedView=null;ClearNode(ref room);area=name;room=Node(name,transform);robot=null;
        bool or=name=="wards";
        bool changing=name=="change"||name.StartsWith("dressed");
        var shellMesh=assets.Piece(or?"sterile":name=="entry"?"intakeShell":changing?"changeShell":"base",room);
        Transform lockers=null,lockerDoors=null;
        if(changing){lockers=assets.Piece("lockers",room);lockerDoors=assets.Piece("lockerDoors",room);}
        if(or)assets.Piece("airCanopy",room);
        if(name=="entry"){assets.Piece("front",room);assets.Piece("sideDoors",room);}
        var contents=assets.Piece(name,room);
        if(changing&&!player.vr)room.gameObject.AddComponent<DressingMirror>().Setup(player.eye,contents,shellMesh,lockerDoors,lockers,assets);
        assistant=instructor=null;
        if(name=="entry")instructor=SpawnStaff("issue",V(1.187f,0,2.58f),180,1f);
        if(name=="stock")FitSterileShelves();
        RoomLight9(name);
        if(name=="stock")instructor=SpawnStaff("trainer",V(-.479f,0,-1.15f),147,1.5f);
        if(or){
            instructor=SpawnStaff("doctor",V(2.125f,0,.86f),-128,1.72f);
            assistant=SpawnStaff("nurse",V(-2.47f,0,-.1f),126,0);
            robot=Node("达芬奇 · 患者车",room);
            ImportedCart.Body(assets,robot);ImportedCart.Console(assets,room);
            lastDock=-2;
        }
        if(name=="entry")player.Place(V(0,0,-5.385f),V(.015f,.956f,-3.28f));
        else if(name=="stock")player.Place(V(.69f,0,-2.51f),V(.162f,.795f,.17f));
        else if(or)player.Place(V(1.26f,0,-3.72f),V(.4f,1.54f,-.32f));
        else if(name=="change")player.Place(V(.04f,0,.36f),V(-.28f,1.37f,3.02f));
    }
    Transform bedView;int whichBed;
    void Rebuild(){
        rebuildSerial++;
        ClearNode(ref stations);ClearNode(ref carried);
        targets.Clear();stations=Node("Actions",transform);inspection=null;
        dwellSeconds.Clear();pressedSpot=returnPoint=null;fixture=latchRotor=activeKnob=null;
        travel=false;recalling=false;CancelWalk();dragSample=false;
        if(Task?.kind!="wire")ResetBoard();
        holdTime=0;phaseStart=Time.unscaledTime;pending=0;
        Hud();
        if(prep<8)Prepare();
        else{
            Area(AtDoor||Code=="S01"||Code=="S02"?"stock":"wards");
            if(area=="wards"){
                int requiredBed=Code=="C01"?-1:4;
                if(bedView==null||whichBed!=requiredBed){
                    ClearNode(ref bedView);whichBed=requiredBed;
                    bedView=assets.Piece("bed"+whichBed,room);
                    if(requiredBed==-1)AttachPatient();
                }
                if(robot)robot.gameObject.SetActive(!Renal||Code!="C01");
                DevicePose();ShowAssembly();ShowPorts();
                StationaryDisplay();
                if(Code=="C01"&&!Renal)Piece("supply");
                if(Task.kind!="park"&&Task.kind!="laser"&&Task.kind!="ports"){robot.localPosition=Vector3.zero;robot.localRotation=Quaternion.identity;}
            }
            if(sealedCounts!=null&&area=="stock")SealedTrolley();
            if(AtBrief||AtDoor||AtBed)Dispatch();else Module();
        }
        int done=prep<8?prep+((prep>2||prep==2&&placedPair)?1:0):index;
        int total=prep<8?9:tasks.Length;
        string section=AtBrief?"任务领取":AtDoor?"封车交接":Title;
        heading.text=(operation!=Operation.Unassigned?ShortCase+"   ·   ":"")+section+"    "+(done+1)+" / "+total+
          (exam||prep<8?"":"     "+points.Values.Sum().ToString("0.#")+" 分");
        ui.Box(11,38,880,2,Slate,1,taskRibbon.transform);
        ui.Box(11,38,880f*done/total,2,Mint,1,taskRibbon.transform);
        if(Guided&&ShowRail)heading.text=ShortCase+"   ·   术前备物";
        guide.text=objective;
        if(Code=="S04"||Task?.kind=="position")guide.rectTransform.sizeDelta=new Vector2(564,80);
        subnote.text=player.vr?"左摇杆移动    右摇杆转向    扳机操作    "+(exam?"":"A 到站    X 转向    ")+"B 暂停    Y 归还":
          "左键点地    WASD 移动    右键转头    左键或 E 操作    "+(exam?"":"G 到站    R 转向    ")+"X 归还    Esc 暂停";
        if(IsStock)subnote.text=player.vr?"扳机选品、调数量和拿放    Y 申请归位    B 暂停":"左键点地    E 拿放    1 至 9 选数量    B 收起清单    I 实物    X 归位    T 核对"+(Guided?"    空格 主操作":"");
        if(Task?.kind=="laser")subnote.text=LaserHint;
        var hint=Hint;
        focusRing.gameObject.SetActive(hint!=null&&!(instructorNote&&ShowRail));
        if(hint!=null)ui.SetTextPos(focusRing.rectTransform,hint.pos+Vector3.up*.06f);
        hover.text=hint==null?"请按当前任务操作":hint.name+"    "+Dist(player.position,hint.pos).ToString("0.0")+" 米";
        Hints();WorkAid();
    }
    void NextPrep(){
        prep++;carrying=-1;
        if(prep==7&&operation==Operation.Unassigned){
            // Finish dressing first. No case question is reachable until the explicit confirmation.
            Rebuild();OpenCase(false);return;
        }
        if(prep==4){
            var feet=V(-.51f,0,.49f);
            player.Place(feet,player.vr?feet+player.eye.transform.forward:V(-.76f,1.42f,2.2f));
        }
        Rebuild();
        if(!exam){if(prep==1)Voice(2);if(prep==3)Voice(3);if(prep==4)Voice(4);if(prep==5)Voice(5);}
    }
    bool placedPair;
    void Prepare(){
        Area(prep<6?"entry":prep==6?"change":"dressed"+role);
        if(prep<6){
            beam=Piece("scan");
            for(int i=0;i<2;i++)doors[i]=Piece("gate"+i,V((i==0?-1:1)*(prep>0?.98f:0),0,prep>0?.244f:0));
            if(prep<2)Piece("pair");
            if(prep==3||prep==2&&placedPair){
                storedShoes=Piece("pair");storedShoes.localPosition=V(-.49f,.019f,.195f)-V(-2.62f,1.104f,-2.615f);
                if(prep==2&&IsMoving)storedShoes.localPosition+=V(0,.599f,-.497f);
            }
            if(prep>=3)Piece("homeShoes");
            if(prep<5||role!="S")Piece("short");if(prep<5||role!="C")Piece("long");
        }
        string uniform=role=="S"?"短袖":"长袖";
        switch(prep){
            case 0: placedPair=false;objective="走近门禁，左侧模拟刷卡或右侧模拟刷脸";
                Add("模拟刷卡",V(-1.5f,1.37f,-3.395f),NextPrep,true,.3f,1.55f);
                Add("模拟刷脸",V(1.48f,1.37f,-3.37f),NextPrep,true,.3f,1.55f);break;
            case 1: objective="穿过门洞左转，在黄线外靠入口墙的鞋架上取拖鞋";Add("取消毒拖鞋",V(-2.62f,1.186f,-2.464f),NextPrep,true,.28f,1.46f);break;
            case 2:
                if(!placedPair){
                    objective="对准矮柜上的绿色标识，将拖鞋放到洁净侧";
                    CarrySlippers();
                    Add("放到洁净侧",V(-.49f,.625f,-.302f),()=>{placedPair=true;Rebuild();},true,.33f,1.88f);
                }else{
                    objective="将个人鞋放入矮柜的空格";
                    Add("存入个人鞋",V(0,.31f,-.68f),NextPrep,true,.26f,1.5f);
                }break;
            case 3: objective="完成换鞋，跨过分区矮柜";Add("换鞋并跨过",V(-.49f,.61f,-.55f),NextPrep,true,.36f);break;
            case 4: objective=Job+"领取"+(exam?"对应岗位的":uniform)+"消毒衣";
                for(int i=0;i<2;i++){bool fits=(i==0)==(role=="S");Add(i==0?"短袖消毒衣":"长袖消毒衣",V(-1.296f+1.112f*i,1.097f,1.676f),()=>{if(fits)NextPrep();else Error(exam?"服装与岗位不符":"当前岗位需要"+uniform);},fits,.32f);}
                break;
            case 5: objective="携带"+uniform+"消毒衣进入更衣间";Carry(-2,role=="S"?0x22A595:0x2985A3);foreach(float side in new[]{1f,-1f})Add(side>0?"进入女更衣间":"进入男更衣间",V(side*3.42f,1.36f,2.87f),NextPrep,true,.58f);break;
            case 6: objective="走到穿戴检查镜前，更换"+uniform+"消毒衣";Add("换上消毒衣",V(-.28f,1.35f,2.961f),NextPrep,true,.51f);break;
            default: objective="确认穿戴，前往"+(role=="S"?"示教区":"手术室");Add("核验并通过",V(2.51f,1.33f,3.36f),NextPrep,true,.69f);break;
        }
    }
    void CarrySlippers(){
        ClearNode(ref carried);carried=Node("Slippers",transform);
        var pair=assets.Piece("pair",carried,default,.645f);
        pair.localRotation=Quaternion.Euler(17,180,0);
        pair.localPosition=-(pair.localRotation*V(-2.62f,1.15f,-2.615f))*.645f;
        Follow();
    }
    void Carry(int tool,int color){
        ClearNode(ref carried);carried=Node("Held",transform);
        if(tool>=0)assets.Piece("tool"+(tool+1),carried,default,.32f);
        else if(tool==-2){
            bool isLong=role=="C";
            var shirt=assets.Piece(isLong?"long":"short",carried,default,.63f);
            shirt.localRotation=Quaternion.Euler(-28,0,0);
            shirt.localPosition=-(shirt.localRotation*V(isLong?-.184f:-1.296f,1.055f,1.68f))*.63f;
        }else assets.Piece("folded",carried,default,.83f);
        Follow();
    }
    void Follow(){
        if(!carried)return;
        if(player.vr){
            if(carried.gameObject.activeSelf!=player.tracked[holder])carried.gameObject.SetActive(player.tracked[holder]);
            if(!player.tracked[holder])return;
            var hand=player.hands[holder];
            var p=hand.position+hand.forward*.12f-hand.up*.035f;
            var rot=hand.rotation;
            if(IsMoving&&(hasParcel&&!pickedUp||!hasParcel&&pickedUp)){
                p=Vector3.Lerp(p,toPos,armReach);
                if(carriedLead&&Task?.kind=="wire"&&hasParcel){
                    rot=Quaternion.Slerp(rot,Quaternion.Euler(0,180,0)*Quaternion.Inverse(carriedLead.localRotation),armReach);
                    p-=V(0,0,.102f)*armReach;
                }
            }
            if(IsMoving&&(hasParcel&&!pickedUp||!hasParcel&&pickedUp))AlignGrip(ref p,ref rot,armReach);
            var diff=p-player.position;
            if(diff.sqrMagnitude<.046f)p=player.position+diff.normalized*.215f;
            carried.SetPositionAndRotation(p,rot);RunLead();
        }
        else CarryAtHand();
    }
    bool CanStand(Vector3 p){
        if(page==Page.Tour)return TourClear(p.x,p.z);
        if(Mathf.Abs(p.x)>4.6f||p.z< -5.78f||p.z>(area=="entry"||area=="change"||area.StartsWith("dressed")?3.28f:2.79f))return false;
        bool In(float x,float z,float w,float d)=>Mathf.Abs(p.x-x)<w&&Mathf.Abs(p.z-z)<d;
        if(area=="entry"){
            if(Mathf.Abs(p.x)>3.39f||p.z< -5.414f)return false;
            if(prep==0&&p.z> -3.68f)return false;
            if(prep<4&&p.z> -2.72f&&p.x>1.879f)return false;

            if(In(0,-3.14f,5,.46f)&&Mathf.Abs(p.x)>.85f)return false;
            if(prep<4&&p.z> -1.003f||prep>=4&&p.z<.17f)return false;
            if(In(-2.62f,-2.626f,1.152f,.52f)||In(-3.21f,-1.58f,.46f,.47f))return false;
            if(In(0,1.76f,2.322f,.553f)||In(0,2.97f,2.287f,.74f))return false;
        }else if(area=="stock"){
            if(In(-3.82f,3.18f,1.17f,.59f)||In(3.82f,3.18f,1.17f,.59f)||In(-4.5f,-.95f,.59f,.94f)||In(4.5f,-2.02f,.63f,1.84f)||In(-.52f,-1.15f,.35f,.335f))return false;
            if(In(-2.41f,1.86f,2.2f,.62f)||In(.26f,.28f,.72f,.56f)||In(2.54f,.54f,1.06f,.71f))return false;
        }else if(area=="wards"){
            if(OperatingRoom.Blocked(p))return false;
            if(Renal&&AtBed&&In(1.53f,-.56f,.77f,.34f))return false;
            if(Task?.kind=="position"&&RenalBedObstacle(p))return false;
            if(Code=="C04"&&RenalPlatformObstacle(p))return false;
            if(In(-2.47f,-.1f,.37f,.385f)||In(2.125f,.86f,.381f,.388f))return false;
            if(In(-3.70f,-.18f,.98f,1.05f)||In(-1.40f,1.90f,.49f,.53f)||In(2.92f,2.02f,.48f,.58f)||In(-3.83f,2.80f,.94f,.55f)||In(3.80f,3.12f,1.17f,.57f)||In(4.41f,-3.54f,.54f,.95f))return false;
            if(In(0,-.47f,.77f,1.44f)||In(0,1.315f,.85f,.64f)||In(-2.15f,1.7f,.77f,.77f)||In(3.7f,1.94f,.74f,.7f))return false;
            if((Code=="S03"||Code=="S04"||Code=="S05")&&In(0,-2.07f,.804f,.54f))return false;
            if(In(3.705f,1.265f,.728f,.603f))return false;

            if(Code=="C02"&&In(1.67f,-1.473f,.69f,.42f))return false;
            if(Code=="C01"&&(In(-2.51f,-1.88f,1.25f,.55f)||Task?.kind!="position"&&In(-.35f,-2.4f,.75f,.51f)))return false;
        }else{
            if(Mathf.Abs(p.x)>3.27f||p.z< -3.27f||In(-.28f,3.14f,1.05f,.58f))return false;
            if(In(0,-2.11f,.745f,1.215f))return false;
            float x=Mathf.Abs(p.x);
            if(Mathf.Abs(x-2.016f)<.55f&&(Mathf.Abs(p.z+2.11f)<1.224f||Mathf.Abs(p.z-.762f)<1.219f))return false;
            if(In(1.61f,.33f,.35f,.28f))return false;
        }
        return true;
    }
    void Walk(){
        if(!player.vr){MoveDesktop();return;}
        var mv=Vector2.ClampMagnitude(player.move,1);
        speed=Mathf.MoveTowards(speed,mv.magnitude,Delta*7);
        if(mv.sqrMagnitude<.005f)return;
        var f=Flat(player.eye.transform.forward).normalized;
        Vector3 delta=(f*mv.y+Vector3.Cross(Vector3.up,f)*mv.x)*Mathf.Min(Time.unscaledDeltaTime,.06f)*
            (IsPushing?1.03f:1.27f);
        var rig=player.rig;
        if(CanStand(player.position+V(delta.x,0,0)))rig.position+=V(delta.x,0,0);
        if(CanStand(player.position+V(0,0,delta.z)))rig.position+=V(0,0,delta.z);
    }
    void Approach(bool turnOnly=false,bool animate=false){
        Spot target=Best??targets.FirstOrDefault();if(target==null)return;
        var p=Flat(player.position);var q=Flat(target.pos);
        if(!turnOnly&&Task?.kind=="position")p=RenalStand(target);
        else if(!turnOnly&&Task?.kind=="wire")p=WireStand;
        else if(!turnOnly&&Task?.kind=="laser")p=V(-.26f,0,-2.04f);
        else if(!turnOnly&&(Task?.kind=="hold"||Task?.kind=="calibrate"))p=V(-.87f,0,-1.715f);
        else if(!turnOnly&&Task?.kind=="ports")p=V(-.99f,0,-1.31f);
        else if(!turnOnly&&PortPhase&&carrying>=0&&target!=returnPoint)p=V(-.881f,0,-1.427f);
        else if(!turnOnly&&Task?.kind=="armset"&&selections.Count==3)p=V(-1.27f,0,-1.737f);
        else if(!turnOnly&&IsStock&&role=="S"&&selected>=30&&target.pos.x< -4.1f)p=V(-3.01f,0,target.pos.z);
        else if(!turnOnly&&prep==1)p=V(-2.62f,0,-1.196f);
        else if(!turnOnly&&prep==2&&!placedPair)p=V(-.49f,0,-1.338f);
        else if(!turnOnly&&prep==5)p=V(2.84f,0,1.683f);
        else if(!turnOnly){
           for(int r=0;r<24;r++){
              var d=Quaternion.Euler(0,(r%2==0?1:-1)*((r+1)/2)*15f,0)*Vector3.back;
              var pos=q+d*(Task?.kind=="laser"?1.28f:1.34f);
              if(CanStand(pos)){p=pos;break;}
           }
        }
        var look=!turnOnly&&!dry&&!player.vr&&Task?.kind=="wire"?WireFocus:target.pos;
        if(animate&&!player.vr){StartTravel(p,look,turnOnly);return;}
        CancelWalk();player.Place(p,look);Follow();
    }
    static float Dist(Vector3 a,Vector3 b)=>Flat(a-b).magnitude;
    Spot Intersect(Ray ray,out float distance){
        float best=1000;Spot closest=null;distance=2;
        foreach(var s in targets){
            var v=s.pos-ray.origin;var along=Vector3.Dot(v,ray.direction);
            if(along<.02f)continue;
            float norm=(ray.GetPoint(along)-s.pos).magnitude/s.radius;
            if(norm>1.1f&&Task?.kind=="wire"&&OnCaption(s,ray))norm=.18f;
            float score=norm+.065f*along;
            if(norm>1.1f||score>=best)continue;
            if(IsStock&&along>2.05f&&s.pos.z>1.12f&&ray.origin.z<-.55f&&new Bounds(Trolley+V(0,-.43f,.15f),V(1.03f,1.04f,.62f)).IntersectRay(ray,out var obstruction)&&obstruction<along-.18f)continue;
            best=score;closest=s;distance=along;
        }
        return closest;
    }
    bool requireRelease;
    bool OverHud()=>page==Page.Work&&ui.rayLength>0&&ui.BlocksFloor(ui.pointer);
    void EndDwell(){
        if(pressedSpot==null)return;
        pressedSpot=null;holdTime=0;
        if(progress)progress.rectTransform.sizeDelta=new Vector2(0,4);
    }
    void Update(){
        if(!ready||photoMode)return;
        if(page==Page.Tour){TourTick();return;}
        if(page!=Page.Work&&GuideBusy)GuideStop();
        if(page!=Page.Work&&FloorWalking)CancelWalk();
        player.Read(page==Page.Work&&!busy&&!IsMoving);
        if(!player.held)requireRelease=false;
        if(!player.vr&&LabInput.GetKeyDown(KeyCode.F2)&&contact){
            contact.enabled=!contact.enabled;
            if(!dry)PlayerPrefs.SetInt("desk.contact",contact.enabled?1:0);
            if(page==Page.Work)Pop(contact.enabled?"精细光影":"流畅模式");
        }
        if(IsMoving){if(!GuideInterrupted())AdvanceAction(Delta);return;}
        if(busy&&page==Page.Work){Animate();return;}
        if(page==Page.Work&&LabInput.GetKeyDown(KeyCode.F1)){legend=!legend;Hints();}
        // Use the mouse rather than recentering the laser at the instant E is pressed.
        if(page==Page.Work&&!player.vr&&!player.locked&&Task?.kind=="laser"&&!LabInput.GetMouseButton(1))
            player.aim=player.eye.ScreenPointToRay(LabInput.mousePosition);
        var oldPage=page;
        bool uiHit=ui.Handle()||OverHud();
        if(uiHit&&player.down&&!ThroughLens(out _))requireRelease=true;
        if(oldPage!=page){CancelWalk();EndDwell();return;}
        if(page==Page.Detail){player.Beam(ui.rayLength);DetailInput(uiHit);return;}
        if(player.back){
            if(page==Page.Home&&leaving){Home();return;}
            if(page==Page.Procedure&&caseShortcut)Select();else if(page==Page.Work){CancelWalk();travel=false;Pause();}else if(page==Page.Pause)Resume();else if(page!=Page.Home)Home();
            return;
        }
        if(page!=Page.Work){
            player.Beam(ui.rayLength);
            if(page==Page.Procedure){CaseKeys();return;}
            if(page==Page.Home&&leaving)return;
            if(page==Page.Home&&LabInput.GetKeyDown(KeyCode.Alpha1))Begin("S");
            if(page==Page.Home&&LabInput.GetKeyDown(KeyCode.Alpha2))Begin("C");
            return;
        }
        if(!player.vr&&LabInput.GetKeyDown(KeyCode.V)&&macroSpotActive&&!exam){LensToggle();return;}
        if(!busy&&!player.vr&&!IsStock&&ui.ChooseDigit())return;
        if(!busy&&(!uiHit||!player.down))AdjustKeys();
        if(page!=Page.Work)return;
        if(!busy){
            Walk();
            if(player.go||player.secondary){
                if(exam)Pop("考核中请自行移动和瞄准");
                else Approach(!player.go,true);
            }
            GuideTick(uiHit);
        }
        if(travel){EndDwell();Follow();Animate();return;}
        if(player.cancel&&carrying>=0){
            EndDwell();
            if(IsStock)CancelBatch();
            else if(returnPoint!=null){
                recalling=!recalling;
                guide.text=recalling?"归还物品   对准原位操作，再按 "+ReturnKey+" 取消归还":objective;
                if(macroSpotActive){EndDwell();RefreshAid();}
                Pop(recalling?"请把手中物品放回原位":"继续当前操作");
            }else Pop("请先完成当前操作");
            return;
        }
        Follow();Animate();
        bool through=ThroughLens(out Ray targetRay);
        var hit=Intersect(targetRay,out float length);
        if(Task?.kind=="laser")LaserInput(ref hit,ref uiHit,ref length);
        if(through){
            uiHit=false;
            if(player.down&&hit!=null&&!CanOperate(hit)){requireRelease=true;Pop("请先走近设备，或按 G 辅助到站");return;}
        }
        player.Beam(uiHit?ui.rayLength:length);
        var hint=Hint;
        if(hint!=null){
            ui.SetTextPos(focusRing.rectTransform,hint.pos+Vector3.up*.06f);
            focusRing.rectTransform.localScale=Vector3.one*(1+.07f*Mathf.Sin(Time.time*3));
        }
        if(inspection&&Task?.kind=="identify"){
            if(!LabInput.GetMouseButton(0))dragSample=false;
            if(!player.vr&&LabInput.GetMouseButtonDown(0)&&!uiHit)
                dragSample=new Bounds(inspection.position,V(1.08f,.4f,.42f)).IntersectRay(player.aim);
            if(dragSample&&!uiHit)turnAngle-=LabInput.GetAxisRaw("Mouse Y")*6;
            inspection.localRotation=Quaternion.Euler(turnAngle+(Time.time-phaseStart)*20f,0,0);
        }
        var sel=uiHit?hint:hit??hint;
        UpdateContact(hit,uiHit);
        if(sel!=null){
            var d=Dist(player.position,sel.pos);
            string suffix=!CanOperate(sel)?(player.vr?"    请靠近":"    点击走近"):dwellSeconds.TryGetValue(sel,out var seconds)?"    按住 "+seconds.ToString("0.##")+" 秒":player.vr?"    扳机操作":"    点击或 E 操作";
            hover.text=(hit!=null&&!uiHit?"瞄准   ":"目标   ")+sel.name+"     "+d.ToString("0.0")+" 米"+suffix;
        }else hover.text="请按当前任务操作";
        if(HasWalkNote)hover.text=WalkCaption;
        // Display manual dwell instructions only when the player actually
        // aims at an object. Do not compete with the guided primary action.
        if(Guided&&ShowRail&&!instructorNote){
            bool visible=HasWalkNote||legend||(hit!=null&&!uiHit&&!GuideBusy);
            if(actionStrip.gameObject.activeSelf!=visible)actionStrip.gameObject.SetActive(visible);
            if(visible&&!HasWalkNote&&hit!=null)hover.text="手动操作    "+hover.text;
        }
        if(uiHit&&!FloorWalking&&IsStock&&!compactStock&&StockRows.Contains(ui.pointer))hover.text=carrying<0?"滚轮翻页    /    B 收起清单":"请先放妥手中的物品";
        feedback.text=Time.unscaledTime<alertEnd?message:"";
        if(alertPanel&&alertPanel.gameObject.activeSelf!=(!String.IsNullOrEmpty(feedback.text)))alertPanel.gameObject.SetActive(!String.IsNullOrEmpty(feedback.text));
        if(GuideBusy||busy||uiHit||travel||requireRelease||(player.vr&&!player.tracked[player.hand])){EndDwell();return;}
        if(player.vr&&carried&&(!player.tracked[holder]||holder!=player.hand)){
            EndDwell();
            if(player.down)Pop(holder==0?"请用持物的左手操作":"请用持物的右手操作",true);
            return;
        }
        if(pressedSpot!=hit)EndDwell();
        if(CanOperate(hit)&&dwellSeconds.TryGetValue(hit,out float need)){
            bool hold=Task.kind=="laser"?DualAligned():player.vr?(player.hand==0?player.leftHeld:player.rightHeld):player.rightHeld;
            if(!hold){EndDwell();return;}
            pressedSpot=hit;
            // Ignore long frames (tracking hiccups / sleep-resume) as sustained input.
            holdTime+=Delta;
            progress.rectTransform.sizeDelta=new Vector2(514*Mathf.Clamp01(holdTime/need),5);
            if(holdTime>=need){EndDwell();requireRelease=true;StartAction(hit);}return;
        }
        EndDwell();
        if(!player.down||dragSample)return;
        if(!through&&!CanOperate(hit)&&PointerWalk(hit))return;
        if(hit==null){Pop("请瞄准物品或操作点",true);return;}
        if(!CanOperate(hit)){Pop("请沿通道走到物品前方",true);return;}
        requireRelease=true;
        StartAction(hit);
    }
}
