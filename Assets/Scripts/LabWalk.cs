using UnityEngine;
using static UnityEngine.Mathf;

public sealed partial class NursingLab {
    FloorRoute floorRoute;
    LabWalkMark walkMark;
    bool FloorWalking {get;set;}
    int walkCorner;
    float walkSpeed,walkRemaining,walkNoticeUntil;
    string walkNotice;
    Spot walkFocus;
    bool dragSample;
    bool HasWalkNote=>FloorWalking||walkNoticeUntil>Time.unscaledTime||pilot.Active;
    string WalkCaption=>pilot.Active?GuideCaption:FloorWalking?
        "步行中   "+walkRemaining.ToString("0.0")+" 米     ·     WASD 接管":walkNotice;
    void CancelWalk(){
        FloorWalking=false;walkFocus=null;walkSpeed=walkRemaining=walkNoticeUntil=0;
        walkMark?.Hide();
    }
    void WalkBlocked(){
        if(page==Page.Tour){
            walkNotice="请点击可达的地面，换鞋区矮柜需要靠近后按 E 跨过";
            walkNoticeUntil=Time.unscaledTime+1.8f;
        }else Pop(prep==0?"请点门前地面，走近后点击门禁":prep==3?"靠近矮柜后点击换鞋标识跨过":"请点击通道内的空地");
    }
    // The rooms use batched graphics with no physics colliders. Ray-test wall segments
    // separately, so a low cabinet can be walked around but walls never become shortcuts.
    bool HiddenByWall(Vector3 from,Vector3 to){
        Vector3 delta=Flat(to-from);
        float length=delta.magnitude;
        if(length<.01f)return false;
        var ray=new Ray(Flat(from),delta/length);
        if(page==Page.Tour){
            foreach(var block in tour.blocks){
                if(Min(block.w,block.d)>.25f&&!(Abs(block.z-2.6f)<.02f&&block.d<.36f))continue;
                var bounds=new Bounds(V(block.x,0,block.z),V(block.w,3,block.d));
                if(bounds.IntersectRay(ray,out float hit)&&hit<length-.015f)return true;
            }
        }else if(area=="entry"&&(from.z+3.14f)*(to.z+3.14f)<0){
            float t=(-3.14f-from.z)/delta.z;
            if(prep==0||Abs(from.x+delta.x*t)>1.01f)return true;
        }
        return false;
    }
    bool FloorPoint(Ray ray,out Vector3 goal){
        goal=default;
        if(ray.direction.y>=-.012f||ray.origin.y<=0)return false;
        var p=Flat(ray.GetPoint(-ray.origin.y/ray.direction.y));
        var from=Flat(player.position);
        // The opening view is shallow. Give the user a small target strip at the closed gate.
        if(page==Page.Work&&prep==0&&p.z> -3.68f&&p.z<=-3.02f)p.z=-3.76f;
        if(HiddenByWall(from,p))return false;
        if(CanStand(p)){goal=p;return true;}
        // Permit floor clicks just at the edge of the user's collision radius.
        for(int k=1;k<=5;k++)for(int i=0;i<16;i++){
            var q=p+Quaternion.Euler(0,i*22.5f,0)*Vector3.forward*(k*.05f);
            if(!CanStand(q)||HiddenByWall(from,q))continue;
            goal=q;return true;
        }
        return false;
    }
    bool StandNear(Spot target,out Vector3 goal){
        goal=default;
        var p=Flat(target.pos);
        var approach=Flat(player.position-p).normalized;
        if(HiddenByWall(player.position,p))return false;
        // Prefer standing on the side the user clicked. Check a clear aisle in front
        // of the target, without requiring the patient bed or shelf itself to be walkable.
        for(int d=0;d<3;d++){
            float radius=Min(target.range-.10f,1.28f)-d*.18f;
            if(radius<.44f)break;
            for(int k=0;k<24;k++){
                var direction=Quaternion.Euler(0,(k%2==0?1:-1)*((k+1)/2)*15f,0)*approach;
                var candidate=p+direction*radius;
                if(!CanStand(candidate)||HiddenByWall(candidate,p))continue;
                if(d<2&&!CanTravel(candidate,candidate-direction*.305f))continue;
                goal=candidate;return true;
            }
        }
        return false;
    }
    bool PlotWalk(Ray aim,Spot target=null){
        CancelWalk();
        var start=Flat(player.position);
        Vector3 goal;
        bool valid=target==null?FloorPoint(aim,out goal):StandNear(target,out goal);
        if(!valid||Dist(start,goal)<.045f)return false;
        if(floorRoute==null)floorRoute=new FloorRoute(this);
        if(!floorRoute.Find(start,goal,path))return false;
        travel=false;
        gaitVelocity=default;
        walkCorner=1;walkFocus=target;
        for(int i=1;i<path.Count;i++)walkRemaining+=Dist(path[i-1],path[i]);
        FloorWalking=true;
        if(walkMark==null)walkMark=new LabWalkMark(transform,assets);
        walkMark.Show(path);
        return true;
    }
    bool PointerWalk(Spot target=null){
        if(player.vr||player.move.sqrMagnitude>.01f||!LabInput.GetMouseButtonDown(0)||
           LabInput.GetMouseButton(1)||LabInput.GetKey(KeyCode.E)||ui.BlocksFloor(ui.pointer))return false;
        if(page==Page.Work){
            if(dragSample||pressedSpot!=null)return false;
            requireRelease=true;
        }
        if(!PlotWalk(player.aim,target))WalkBlocked();
        return true;
    }
    float Pace=>page==Page.Work&&IsPushing?1.03f:LabInput.GetKey(KeyCode.LeftShift)?3.62f:2.28f;
    void AdvanceWalk(float dt){
        const float brake=10f;
        var feet=Flat(player.position);
        walkSpeed=MoveTowards(walkSpeed,Min(Pace,Sqrt(2*brake*walkRemaining)),brake*dt);
        float left=Max(.0001f,walkSpeed*dt);
        while(walkCorner<path.Count&&left>0){
            var end=path[walkCorner];
            float distance=Dist(feet,end),stepLength=Min(left,distance);
            var q=distance<=left?end:Vector3.MoveTowards(feet,end,left);
            if(!CanStand(q)||!CanTravel(feet,q,.013f)){
                CancelWalk();WalkBlocked();return;
            }
            feet=q;
            walkRemaining=Max(0,walkRemaining-stepLength);
            left-=stepLength;
            if(distance<=stepLength)walkCorner++;
        }
        if(LabInput.GetMouseButton(1)||player.locked||LabInput.GetKey(KeyCode.RightArrow)||
           LabInput.GetKey(KeyCode.LeftArrow)||LabInput.GetKey(KeyCode.UpArrow)||LabInput.GetKey(KeyCode.DownArrow))walkFocus=null;
        if(walkFocus!=null){
            var look=Vector3.RotateTowards(player.eye.transform.forward,(walkFocus.pos-feet-V(0,1.62f,0)).normalized,dt*3.5f,0);
            player.Place(feet,feet+V(0,1.62f,0)+look);
        }else player.rig.position+=feet-Flat(player.position);
        speed=MoveTowards(speed,Clamp01(walkSpeed*.433f),dt*8);
        if(walkCorner==path.Count){
            var arrived=walkFocus;
            CancelWalk();
            if(arrived!=null&&CanOperate(arrived)&&Intersect(new Ray(player.position,player.eye.transform.forward),out _)==arrived){
                bool hold=dwellSeconds.ContainsKey(arrived);
                walkNotice="已到达    "+arrived.name+(hold?"    按住 E 操作":"    点击物品或按 E 操作");
                walkNoticeUntil=Time.unscaledTime+1.65f;
            }
            return;
        }
        walkMark.Update(path,walkCorner,feet);
    }
    bool CheckWalk(){
        if(!FloorWalking)return false;
        if(player.move.sqrMagnitude>.01f||player.down||player.back||player.cancel||player.go||player.secondary){
            CancelWalk();return false;
        }
        AdvanceWalk(Delta);return true;
    }
}
