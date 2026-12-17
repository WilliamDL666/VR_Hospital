using System.Collections.Generic;
using UnityEngine;
using static LabAssets;
using static PanelUI;

public sealed partial class NursingLab {
    // Each placement consumes one specific item from the signed bedside inventory.
    // The completed prefix of the case is the source of truth, including after pause.
    sealed class SeatAction {
        public readonly string label;
        public readonly int item;
        public readonly Vector3 point,rotation,scale;
        public SeatAction(string label,Vector3 point,int item=-1,Vector3 rotation=default,Vector3 scale=default){
            this.label=label;this.point=point;this.item=item;this.rotation=rotation;
            this.scale=scale==default?Vector3.one:scale;
        }
    }
    static readonly string[] seatItems={"背部体位垫","腿部体位垫","环形保护圈","腰托","腰托固定器","棉垫","头圈","托手板","约束带","沙袋","小被子"};
    static readonly string[] seatNames={"术前复核","床旁推车","遮盖与对位","安置上臂","协同移位","同轴转动","双臂安置","腿部保护","腹背支撑","盖被与固定","体位复查"};
    static readonly Vector3 seatDock=V(1.98f,0,-1.66f);
    static readonly SeatAction[][] seatPlan={
        new[]{
            new SeatAction("核对腕带与患者信息",V(.28f,1.108f,-.378f)),
            new SeatAction("核对手术部位与手术单",V(.448f,1.115f,-.766f)),
            new SeatAction("复核皮肤完整性",V(.285f,1.082f,-.512f))
        },
        new[]{
            new SeatAction("握住体位用品车扶手",V(.518f,.919f,-.085f)),
            new SeatAction("推至床旁停靠位并确认",seatDock+V(0,.92f,-.32f))
        },
        new[]{
            new SeatAction("平卧遮盖保暖，保护隐私",V(0,1.191f,-.57f),10),
            new SeatAction("下移身体，使第 12 肋下缘对齐腰桥上缘",V(.178f,1.16f,-.305f))
        },
        new[]{
            new SeatAction("装上带棉垫的托手板",V(.57f,.954f,-.07f),7),
            new SeatAction("健侧上臂移至垫面",V(.276f,1.113f,-.21f))
        },
        new[]{
            new SeatAction("与麻醉师、医生确认同步移位",V(.378f,1.046f,.315f)),
            new SeatAction("共同抬起，同步移至患侧床沿",V(.232f,1.137f,-.38f))
        },
        new[]{
            new SeatAction("沿同一纵轴协同转至半侧卧位 60°",V(.104f,1.216f,-.203f)),
            new SeatAction("头下放置头圈，耳廓对准空隙",V(.072f,1.137f,.346f),6)
        },
        new[]{
            new SeatAction("健侧手臂前伸，与托手板平行",V(.542f,1.101f,-.054f)),
            new SeatAction("将健侧手臂固定在托手板上",V(.582f,1.115f,-.046f),8,V(0,90,0),V(.73f,.70f,.91f)),
            new SeatAction("患侧手臂伸展固定于体侧，维持功能位",V(-.089f,1.466f,-.242f))
        },
        new[]{
            new SeatAction("双腿伸直，检查下腿自然伸展",V(.062f,1.275f,-1.046f)),
            new SeatAction("下腿垫小被，保护膝部及外踝",V(.096f,.978f,-1.172f),10,V(0,90,0),V(1.52f,.74f,.93f)),
            new SeatAction("上腿放置腿部体位垫",V(.018f,1.228f,-1.144f),1,V(0,90,-4),V(.91f,.61f,.87f)),
            new SeatAction("下腿脚踝加环形保护圈",V(.089f,1.127f,-1.351f),2,V(90,0,0),V(1.18f,1,1.18f)),
            new SeatAction("上腿脚踝加环形保护圈",V(-.04f,1.353f,-1.351f),2,V(90,0,0),V(1.18f,1,1.18f))
        },
        new[]{
            new SeatAction("腹侧放置沙袋",V(.254f,.994f,-.295f),9,V(0,90,0)),
            new SeatAction("安放背部体位垫",V(-.198f,1.209f,-.326f),0,V(90,90,0),V(1.09f,.75f,1)),
            new SeatAction("锁定第一处腰托固定器",V(-.438f,.944f,-.156f),4,V(0,180,0)),
            new SeatAction("第一处加软垫，避免腰托直接接触",V(-.258f,1.219f,-.156f),5,V(0,0,90),V(.87f,.73f,1)),
            new SeatAction("安装第一处腰托，距手术野至少 15 cm",V(-.343f,1.187f,-.156f),3,V(0,-90,0)),
            new SeatAction("锁定第二处腰托固定器",V(-.438f,.944f,-.501f),4,V(0,180,0)),
            new SeatAction("第二处加软垫，避免腰托直接接触",V(-.258f,1.219f,-.501f),5,V(0,0,90),V(.87f,.73f,1)),
            new SeatAction("安装第二处腰托，距手术野至少 15 cm",V(-.343f,1.187f,-.501f),3,V(0,-90,0)),
            new SeatAction("复核两处隔垫及与手术野的间距",V(-.324f,1.283f,-.337f))
        },
        new[]{
            new SeatAction("展开保暖被，覆盖下身",V(.014f,1.475f,-.692f)),
            new SeatAction("大腿约束带距膝关节 5 cm 处固定",V(.018f,1.493f,-.975f),8,default,V(1.35f,.88f,1)),
            new SeatAction("复核约束带松紧，以容纳一指为宜",V(.158f,1.509f,-.975f))
        },
        new[]{
            new SeatAction("检查半侧卧位与耳廓位置",V(.074f,1.19f,.343f)),
            new SeatAction("复核双臂、躯干支撑并微调",V(.22f,1.22f,-.299f)),
            new SeatAction("复核下肢衬垫与固定",V(.11f,1.388f,-1.171f)),
            new SeatAction("沿床头检查各管路无受压",V(.363f,1.179f,.495f))
        }
    };
    bool Seated(int n,int sub=0)=>Task?.kind=="position"&&(Task.target>n||Task.target==n&&step>sub);
    Transform seatTrolley,privacyQuilt,bedArm,upperArm;
    bool RenalBedObstacle(Vector3 p){
        var cart=Seated(1,1)?seatDock:RenalCartOrigin;
        return (Mathf.Abs(p.x-cart.x)<.766f&&Mathf.Abs(p.z-cart.z)<.528f)
            ||(Seated(3)&&p.x>0&&p.x<1.113f&&Mathf.Abs(p.z+.07f)<.256f);
    }
    Vector3 RenalStand(Spot target){
        var p=Flat(target.pos);
        if(p.z< -1.55f)return p-Vector3.forward*.92f;
        float sign=p.x<-.138f?-1:1;
        var near=V(sign*1.177f,0,Mathf.Clamp(p.z-.15f,-1.32f,.34f));
        return CanStand(near)?near:V(sign*1.18f,0,-.62f);
    }
    string SeatSerial(int id,int used){
        if(sealedIds!=null&&id<sealedIds.Length&&sealedIds[id]!=null&&used<sealedIds[id].Length)return sealedIds[id][used];
        return "K"+(id+1).ToString("00")+"-"+(used+1);
    }

    void PositionRenal(){
        int n=Task.target;
        var plan=seatPlan[n];
        var a=plan[step];
        var point=n==1&&step==0?RenalCartOrigin+a.point:a.point;
        int[] used=new int[seatItems.Length],remaining=new int[seatItems.Length];
        privacyQuilt=null;
        for(int i=0;i<seatPlan.Length;i++){
            for(int j=0;j<seatPlan[i].Length;j++){
                var row=seatPlan[i][j];
                if(row.item<0)continue;
                if(Seated(i,j)){
                    used[row.item]++;
                    if(i==2)SeatQuilt();
                    else {
                        var prop=RenalProp(stations,row.item,row.point,1);
                        prop.localRotation=Quaternion.Euler(row.rotation);prop.localScale=row.scale;
                    }
                }else remaining[row.item]++;
            }
        }
        SeatFittings(n);
        bool fetch=a.item>=0&&carrying<0;
        objective=fetch?"从体位车取 "+seatItems[a.item]+"   "+SeatSerial(a.item,used[a.item])+"   /   "+seatNames[n]:a.label+"   ·   按住";
        ui.Round(651,63,251,41,Night,.94f);
        ui.Label("摆位 "+(n+1)+" / 11    "+seatNames[n]+"    "+(step+1)+" / "+plan.Length,655,63,243,41,15,Mint,true,Mid);
        void Complete(){
            if(a.item>=0){
                if(carrying!=a.item){Error("请先核对体位用品与安置位置");return;}
                LogStep("安置 "+SeatSerial(a.item,used[a.item])+"   "+a.label);
            }else LogStep("床旁操作   "+a.label);
            carrying=-1;
            if(++step==plan.Length)Finish();else Rebuild();
        }
        if(!fetch)Add(a.label,point,Complete,true,n==1?.196f:.142f,n==1?1.23f:1.68f,n==4||n==5&&step==0?.72f:.39f);
        else Add("安置部位",point,()=>Error("手中没有用品，请先到车旁领取"),false,.115f,1.68f);

        // The same eleven pockets are used for pickup, return and the moving cart.
        seatTrolley=Node("床旁用品车",stations,n<2?RenalCartOrigin:seatDock);
        RenalFixture("Positioning trolley",default,12,seatTrolley);
        RenalFixture("Positioning pockets",default,13,seatTrolley);
        int total=0;
        for(int i=0;i<remaining.Length;i++){
            int k=i;
            int units=remaining[k]-(carrying==k?1:0);
            total+=units;
            var pocket=RenalPocket(default,k);
            var home=seatTrolley.localPosition+pocket;
            float s=RenalFit(k,.21f,.153f/Mathf.Max(1,units),.191f);
            for(int j=0;j<units;j++){
                var layer=pocket+V(0,-.091f+(j+.5f)*RenalGeometry(k).bounds.size.y*s,.106f);
                RenalProp(seatTrolley,k,layer,s);
            }
            var tab=pocket+V(0,-.1f,-.055f);
            assets.Shape(seatTrolley,tab,V(.24f,.051f,.007f),!exam&&k==a.item?Green:Slate);
            SurfaceLabel(seatTrolley,tab-V(0,0,.005f),seatItems[k]+" × "+units,.213f,.032f,White);
            if(k==carrying){
                carried=Node("体位用品 "+SeatSerial(k,used[k]),transform);
                RenalProp(carried,k,default,RenalFit(k,.237f,.126f,.187f));
                Follow();
                ReturnTo("放回 "+seatItems[k],home,()=>LogStep("归还 "+SeatSerial(k,used[k])),.113f);
            }else if(fetch&&units>0){
                Add("取 "+seatItems[k],home,()=>{
                    if(k!=a.item){Error("用品不符，请重新核对本步用物");return;}
                    carrying=k;LogStep("从体位车领用 "+SeatSerial(k,used[k]));Rebuild();
                },k==a.item,.107f,1.55f,.23f);
            }
        }
        SurfaceLabel(seatTrolley,V(0,1.73f,-.166f),"体位用品   /   剩余 "+total+" 件",.84f,.054f,White);
        if(carrying>=0){
            // Separate anatomical targets make a misplaced item recoverable in hand.
            foreach(var other in new[]{V(.054f,1.242f,.351f),V(.203f,1.193f,-.436f),V(.066f,1.304f,-1.21f)}){
                if(Vector3.Distance(other,a.point)>.36f)
                    Add("核对安置部位",other,()=>Error("部位不符，当前用品仍在手中"),false,.112f,1.58f);
            }
        }
        RenalPositionTick();
    }
    // Separate the existing closed sleeve and hand surfaces at both shoulders.
    // The source mesh is shared by all cases and is never modified in place.
    Mesh seatTorsoMesh,seatArmMesh,upperArmMesh,seatQuiltMesh;
    void SplitSeatArm(Transform body){
        bedArm=upperArm=null;
        var host=body.GetComponentInChildren<MeshFilter>();
        if(!host||!host.sharedMesh.isReadable)return;
        if(!seatTorsoMesh){
            var source=host.sharedMesh;
            var verts=source.vertices;
            int split=verts.Length;
            while(split>0&&verts[split-1].x>.14f)split--;
            int other=split;
            while(other>0&&verts[other-1].x<-.14f)other--;
            if(other==0||other==split||split==verts.Length)return;
            var full=source.triangles;
            var torso=new List<int>(full.Length);
            var arm=new List<int>();
            var upper=new List<int>();
            List<int> Section(int vertex)=>vertex>=split?arm:vertex>=other?upper:torso;
            for(int i=0;i<full.Length;i+=3){
                var dest=Section(full[i]);
                if(Section(full[i+1])!=dest||Section(full[i+2])!=dest)return;
                dest.Add(full[i]);dest.Add(full[i+1]);dest.Add(full[i+2]);
            }
            seatTorsoMesh=Instantiate(source);
            seatArmMesh=Instantiate(source);
            upperArmMesh=Instantiate(source);
            seatTorsoMesh.SetTriangles(torso,0);seatArmMesh.SetTriangles(arm,0);
            upperArmMesh.SetTriangles(upper,0);upperArmMesh.UploadMeshData(true);
            seatTorsoMesh.UploadMeshData(true);seatArmMesh.UploadMeshData(true);
        }
        var pivot=V(.215f,.018f,.484f);
        bedArm=Node("托手板侧上臂",posture,pivot);
        var sleeve=Instantiate(host,bedArm,false);
        host.sharedMesh=seatTorsoMesh;
        sleeve.sharedMesh=seatArmMesh;sleeve.transform.localPosition=-trunk-pivot;
        pivot.x=-pivot.x;
        upperArm=Node("体侧上臂",posture,pivot);
        var otherSleeve=Instantiate(host,upperArm,false);
        otherSleeve.sharedMesh=upperArmMesh;otherSleeve.transform.localPosition=-trunk-pivot;
    }
    void SeatPoseTick(float t){
        bool preview=Task?.kind=="pose";
        bool side=Seated(5)||preview&&pose==3;
        bool lifting=Seated(4,1)&&!side;
        float z=Seated(2,1)?-.07f:0;
        float roll=side?-60:preview&&pose==0?76:preview&&pose==1?-76:0;
        float height=side?.19f:roll==0?0:.144f;
        var dest=trunk+V(lifting?.109f:side?.018f:0,height+.003f*Mathf.Sin(Time.time*1.41f),z);
        var lift=Mathf.Clamp01((posture.localPosition.x-.005f)*9.5f);
        if(lifting)dest.y+=.046f*Mathf.Sin(lift*Mathf.PI);
        posture.localPosition=Vector3.Lerp(posture.localPosition,dest,t);
        posture.localRotation=Quaternion.Slerp(posture.localRotation,Quaternion.Euler(0,0,roll),t);
        if(bedArm){
            bool extending=Seated(3,1);
            float yaw=Seated(6)?-76:extending?-69:0;
            var align=extending?Quaternion.Inverse(posture.localRotation):Quaternion.identity;
            bedArm.localRotation=Quaternion.Slerp(bedArm.localRotation,align*Quaternion.Euler(0,yaw,0),t);
            bool adjusting=side&&!preview&&!Seated(6,2);
            upperArm.localRotation=Quaternion.Slerp(upperArm.localRotation,Quaternion.Euler(adjusting?12:0,adjusting?6:0,0),t);
        }
        for(int j=0;j<2;j++){
            float angle=preview&&pose==2?62:side&&!preview&&!Seated(7)?8:0;
            float outwards=preview&&pose==2?(j==0?35:-35):0;
            var gap=Seated(7,2)?(j==0?-.03f:.007f):0;
            var hip=V((j*2-1)*.112f+gap,.004f,-.164f);
            thighs[j].localPosition=Vector3.Lerp(thighs[j].localPosition,hip,t);
            thighs[j].localRotation=Quaternion.Slerp(thighs[j].localRotation,Quaternion.Euler(angle,outwards,0),t);
            shins[j].localRotation=Quaternion.Slerp(shins[j].localRotation,Quaternion.Euler(angle>40?-79:-2*angle,0,0),t);
        }
        if(privacyQuilt){
            // Keep the blanket above the clothed model as the trunk rolls beneath it.
            float k=Mathf.Clamp01(Quaternion.Angle(posture.localRotation,Quaternion.identity)/60);
            bool longCover=Seated(9);
            float length=longCover?1.058f:.406f;
            privacyQuilt.localPosition=posture.localPosition+V(0,.144f+.125f*k,-.024f);
            privacyQuilt.localScale=V(.254f-.032f*k,.17f+.136f*k,length);
        }
        // Colleagues move in together and return to their original stations afterwards.
        bool team=Seated(4)&&!Seated(5,1);
        void Assist(Colleague peer,Vector3 spot){
            if(peer==null||!peer.chest)return;
            var chest=peer.chest;
            chest.localPosition=Vector3.Lerp(chest.localPosition,(team?spot:peer.origin)+V(0,1.03f,0),t*.59f);
            if(team)peer.right.localRotation=Quaternion.Slerp(peer.right.localRotation,Quaternion.Euler(-42,0,-31),t);
        }
        Assist(instructor,V(.824f,0,.531f));Assist(assistant,V(-.82f,0,-.59f));
    }
    void RenalPositionTick(){
        if(!seatTrolley||Task?.kind!="position"||Task.target!=1||step!=1)return;
        // The carrier follows the player's approach without cutting through the bed.
        var data=seatPlan[1];
        float remaining=Dist(player.position,data[1].point);
        float shift=1-Mathf.Clamp01((remaining-.92f)/1.38f);
        var corner=V(seatDock.x,0,RenalCartOrigin.z);
        seatTrolley.localPosition=shift<.73f?Vector3.Lerp(RenalCartOrigin,corner,shift/.73f):
            Vector3.Lerp(corner,seatDock,(shift-.73f)/.27f);
    }
    void SeatFittings(int n){
        if(n==0){
            Block(V(.284f,1.052f,-.378f),V(.128f,.111f,.043f),White,PrimitiveType.Sphere);
            for(int i=0;i<6;i++)Block(V(.259f+.009f*i,1.109f,-.378f),V(.004f,.002f,.027f),Ink);
            var tab=Node("核对单",stations,V(.448f,1.113f,-.766f));
            tab.localRotation=Quaternion.Euler(72,-78,0);
            assets.Shape(tab,default,V(.277f,.196f,.014f),Ink);
            assets.Shape(tab,V(0,0,-.009f),V(.246f,.172f,.006f),Ice);
            assets.Shape(tab,V(0,.067f,-.013f),V(.246f,.038f,.004f),Green);
            SurfaceLabel(tab,V(0,.066f,-.016f),"手术核对单   /   模拟",.214f,.024f,White);
            SurfaceLabel(tab,V(0,.011f,-.014f),"右肾部分切除术",.217f,.029f,Ink);
            SurfaceLabel(tab,V(0,-.047f,-.014f),"腕带    部位    皮肤",.195f,.017f,Green);
            Block(V(.436f,1.01f,-.758f),V(.028f,.207f,.031f),Slate);
        }
        if(n==1&&step==1){
            for(int s=-1;s<=1;s+=2){
                Block(seatDock+V(s*.563f,.012f,0),V(.03f,.009f,.719f),Mint);
                Block(seatDock+V(0,.013f,s*.348f),V(1.136f,.009f,.03f),Mint);
            }
            Block(seatDock+V(0,.43f,-.351f),V(.021f,.852f,.021f),Slate);
            Block(seatDock+V(0,.92f,-.35f),V(.379f,.096f,.019f),Green);
            SurfaceLabel(stations,seatDock+V(0,.92f,-.362f),"体位车停靠",.32f,.049f,White);
        }
        if(n==2){
            Block(V(.323f,.948f,-.305f),V(.242f,.017f,.014f),Amber);
            Block(V(.441f,.962f,-.305f),V(.031f,.026f,.064f),Green);
        }
        if(Seated(3)){
            Block(V(.585f,.993f,-.07f),V(.596f,.015f,.17f),0xEBF2E6);
            Block(V(.437f,.919f,-.067f),V(.113f,.037f,.153f),Slate);
        }
        if(n==4){
            var p=seatPlan[4][0].point;
            Block(p,V(.139f,.041f,.104f),Slate);
            Block(p+V(0,.019f,0),V(.052f,.01f,.052f),step==0?Amber:Mint,PrimitiveType.Cylinder);
            Block(p-V(0,.06f,0),V(.055f,.112f,.063f),Ink);
        }
        if(Seated(5,1)){
            // Fill the gap between the headrest and the new ring.
            Block(V(.072f,1.057f,.346f),V(.292f,.047f,.292f),0xC7DAD9,PrimitiveType.Cylinder);
        }
        if(Seated(6,1)){
            for(int s=-1;s<=1;s+=2)Block(V(.582f,1.05f,-.046f+.102f*s),V(.068f,.137f,.013f),0x427A86);
        }
        if(Seated(9,1)){
            for(int s=-1;s<=1;s+=2)Block(V(.018f+s*.21f,1.278f,-.975f),V(.012f,.412f,.077f),0x427A86);
        }
        for(int k=0;k<2;k++){
            if(!Seated(8,2+k*3))break;
            float z=k==0?-.156f:-.501f;
            Block(V(-.392f,1.004f,z),V(.028f,.183f,.034f),0x93B2BA);
            Block(V(-.421f,.916f,z),V(.095f,.024f,.039f),Slate);
        }
        if(Seated(5)){
            // The lines are parked on the bed rail, clear of the head and ring.
            Block(V(.428f,1.012f,.569f),V(.026f,.351f,.026f),0x91A9B5);
            Block(V(.435f,.877f,.569f),V(.076f,.054f,.087f),Slate);
            Block(V(.398f,1.188f,.573f),V(.103f,.034f,.087f),Slate);
            for(int i=0;i<2;i++){
                float x=.364f+i*.041f;
                var a=V(x,1.205f,.565f);
                var b=V(x,1.18f,.495f);
                void Segment(Vector3 start,Vector3 end){
                    var tube=Block((start+end)*.5f,V(.011f,(end-start).magnitude*.51f,.011f),
                        i>0?0xA5DEDB:0xC7E3F4,PrimitiveType.Cylinder);
                    tube.up=end-start;
                }
                Segment(a,b);
                for(int j=1;j<=9;j++){
                    float u=j/9f;
                    var bend=V(x+.035f*u,1.18f-.288f*u*u,.495f-.217f*u);
                    Segment(b,bend);b=bend;
                }
                Block(V(x,1.18f,.495f),V(.024f,.023f,.041f),i>0?Green:0x387CAB,PrimitiveType.Sphere);
                Block(a,V(.021f,.021f,.035f),White);
                Block(b,V(.037f,.058f,.046f),Slate);
            }
        }
    }
    // A gently pleated half-shell, shaped in local metres in SeatPoseTick.
    void SeatQuilt(){
        if(!seatQuiltMesh){
            const int columns=27,rows=29;
            var points=new Vector3[columns*rows];
            var colors=new Color32[points.Length];
            var indices=new List<int>();
            for(int j=0;j<rows;j++){
                for(int i=0;i<columns;i++){
                    int idx=j*columns+i;
                    float angle=(i/(columns-1f)-.5f)*Mathf.PI;
                    float u=j/(rows-1f);
                    float pleat=.022f*Mathf.Sin(angle*15+u*.76f)+.009f*Mathf.Sin(u*28+angle);
                    points[idx]=V(Mathf.Sin(angle)*(1+pleat*.27f),Mathf.Cos(angle)-1+pleat,-u);
                    colors[idx]=Tint(i==1||j==1||i==columns-2||j==rows-2?0x6BB4AC:0xB8E0D9,0);
                    if(i==0||j==0)continue;
                    int start=idx-columns-1;
                    indices.Add(start);indices.Add(start+1);indices.Add(idx);
                    indices.Add(start);indices.Add(idx);indices.Add(idx-1);
                }
            }
            seatQuiltMesh=new Mesh{name="术中遮盖"};
            seatQuiltMesh.vertices=points;seatQuiltMesh.colors32=colors;
            seatQuiltMesh.SetTriangles(indices,0);seatQuiltMesh.RecalculateNormals();
            seatQuiltMesh.UploadMeshData(true);
        }
        privacyQuilt=Node("展开保暖被",stations);
        privacyQuilt.gameObject.AddComponent<MeshFilter>().sharedMesh=seatQuiltMesh;
        privacyQuilt.gameObject.AddComponent<MeshRenderer>().sharedMaterial=renalCloth?renalCloth:assets.Swatch(White);
        SeatPoseTick(0);
    }
}

