using System.Collections.Generic;
using UnityEngine;
using static LabAssets;
using static PanelUI;
using static UnityEngine.Mathf;

public sealed partial class NursingLab {
    // Reusable training sleeves. The continuous profile closes on its inner wall.
    // Binding, recessed folds, gathers, seam and lining share a single draw call.
    readonly Mesh[] sleeveMeshes=new Mesh[7];
    Material sleeveCloth,sleeveMetal;
    Mesh SleeveGeometry(int type){
        if(sleeveMeshes[type])return sleeveMeshes[type];
        const int sides=52;
        var pos=new List<Vector3>();var uv=new List<Vector2>();
        var clr=new List<Color32>();var faces=new List<int>();
        bool hardware=type==6;
        int accent=type==4?0x207A94:type==5?0x696CB4:Ports[type%4];
        int binding=type==4?0x126578:type==5?0x4F5A84:0x275568;
        void Band(float z,float radius,int rgb,float rumple=0,float shade=1){
            int row=pos.Count;
            for(int i=0;i<sides;i++){
                float u=i/(float)sides,a=u*PI*2;
                float radial=Sin(a*9+z*4)+.65f*Sin(a*17-z*3)+.6f*Sin(a*5-z*2);
                float r=radius+rumple*(.021f*radial+.005f*Cos(21*a));
                float ripple=rumple*(.009f*Cos(a*3+z*4)+.005f*Sin(a*7-z*9));
                if(type==5){
                    float x=Abs(Cos(a)),y=Abs(Sin(a));
                    r*=Pow(x*x*x*x+y*y*y*y,-.25f);
                }
                pos.Add(V(Cos(a)*r,Sin(a)*r,z+ripple));
                uv.Add(new Vector2(u,z+.5f));
                Color c=Tint(rgb)*shade;
                if(rumple>0){
                    c*=.98f+.018f*radial;
                    if(i==sides-4||i==sides-3)c=Color.Lerp(c,Tint(binding),i==sides-4?.45f:.18f);
                }
                c.a=0;clr.Add(c);
                if(row==0)continue;
                int a0=row+i,b=row+(i+1)%sides;
                faces.Add(a0-sides);faces.Add(b-sides);faces.Add(a0);
                faces.Add(a0);faces.Add(b-sides);faces.Add(b);
            }
        }
        if(hardware){
            Band(.48f,.33f,Seal);Band(.48f,.76f,Seal);Band(.45f,.82f,Alloy);
            Band(.36f,.82f,Alloy);Band(.34f,.72f,MetalShade);Band(.24f,.72f,MetalShade);
            Band(.22f,.80f,Ice);Band(-.23f,.80f,0xADD3DC);Band(-.25f,.72f,MetalShade);
            Band(-.29f,.72f,Seal);Band(-.30f,.785f,Alloy);Band(-.38f,.785f,Alloy);
            Band(-.395f,.735f,Seal);Band(-.405f,.70f,Ink);Band(-.41f,.67f,Alloy);
            Band(-.433f,.67f,Alloy);Band(-.438f,.53f,0xD4E4E8);Band(-.441f,.49f,Ink);
            Band(-.447f,.44f,0x264858);Band(-.45f,.405f,Alloy);Band(-.45f,.345f,Alloy);
            Band(-.43f,.33f,Ink);Band(.48f,.33f,Seal);
        }else{
            int cloth=type==5?0xC5CFEB:0xBCDDE6;
            int n=type==0?7:type==1?10:type==2?5:type==3?4:type==4?12:17;
            Band(-.46f,.865f,binding);Band(-.49f,.869f,binding);
            Band(-.50f,.905f,accent);Band(-.50f,.99f,accent);Band(-.493f,1.019f,0xE9F6F9);
            Band(-.486f,1.027f,accent);Band(-.447f,1.027f,accent);Band(-.435f,1.02f,binding);
            Band(-.426f,.963f,binding);Band(-.422f,.962f,cloth,.33f,.81f);
            if(type==3){
                Band(-.39f,.986f,0x829BA4);Band(-.34f,.986f,Alloy);
                Band(-.335f,.958f,Seal);Band(-.25f,.958f,Ink);Band(-.245f,.986f,Alloy);
                Band(-.19f,.986f,Alloy);Band(-.17f,.951f,cloth,.32f);
            }
            float from=type==3?-.165f:-.418f;
            for(int k=0;k<n;k++){
                float cell=(.423f-from)/n,w=from+cell*k;
                float amplitude=.55f+.24f*Sin(1.32f*k+.3f)+.1f*Cos(3.37f*k);
                Band(w,.958f,cloth,.68f,.74f);
                Band(w+cell*.19f,.984f+.069f*amplitude,cloth,.91f,.92f);
                Band(w+cell*.42f,1f+.064f*amplitude,cloth,1,1.055f);
                Band(w+cell*.76f,.983f+.023f*amplitude,cloth,.83f,.97f);
            }
            Band(.424f,.967f,cloth,.44f,.82f);Band(.433f,.97f,cloth,.1f);
            Band(.437f,.991f,binding);Band(.442f,1.017f,accent);
            Band(.487f,1.017f,accent);Band(.497f,1.006f,0xEBF9FD);
            Band(.50f,.885f,binding);Band(.48f,.865f,binding);
            Band(.47f,.866f,0x517281);Band(-.458f,.866f,0x6A8997);Band(-.46f,.865f,binding);
        }
        // Distinct tactile outlines even without the colour cues. Pull loops,
        // locating ears and the magnetic clasp are part of the same mesh.
        void Lug(float angle,float height,float halfWidth,float midZ,int paint,bool hollow){
            const int around=24;
            var radial=V(Cos(angle),Sin(angle),0);
            var cross=V(-Sin(angle),Cos(angle),0);
            int start=pos.Count;
            void Edge(float breadth,float depth,int color){
                int row=pos.Count;
                for(int i=0;i<around;i++){
                    float a=i*(2*PI/around),x=Cos(a),y=Sin(a);
                    float k=breadth*Pow(x*x*x*x+y*y*y*y,-.25f);
                    pos.Add(radial*(.951f+height*(1+x*k))+cross*(y*halfWidth*k)+Vector3.forward*(midZ+depth));
                    uv.Add(new Vector2(x*.2f,y*.2f));clr.Add(Tint(color,0));
                    if(row==start)continue;
                    int v=row+i,w=row+(i+1)%around;
                    faces.Add(v-around);faces.Add(w-around);faces.Add(v);
                    faces.Add(v);faces.Add(w-around);faces.Add(w);
                }
            }
            float inside=hollow?.58f:.001f;
            Edge(inside,-.044f,Ink);Edge(.76f,-.049f,paint);Edge(.93f,-.049f,paint);
            Edge(1,-.031f,0xEAF6FA);Edge(1,.031f,paint);Edge(.93f,.049f,binding);
            Edge(inside,.049f,paint);Edge(inside,-.044f,Ink);
        }
        if(type==0)Lug(PI*.5f,.118f,.219f,-.435f,accent,false);
        if(type==1){
            Lug(0,.218f,.255f,-.42f,accent,true);
            Lug(PI,.218f,.255f,-.42f,accent,true);
        }
        if(type==2){
            Lug(PI*.25f,.148f,.129f,-.419f,accent,false);
            Lug(PI*.75f,.148f,.129f,-.419f,accent,false);
        }
        if(type==3){
            Lug(PI*.50f,.161f,.301f,-.317f,MetalShade,false);
            Lug(PI*.50f,.113f,.235f,-.415f,accent,false);
        }
        var m=new Mesh{name=hardware?"Practice mandrel":"Gathered cuff "+type};
        m.SetVertices(pos);m.SetUVs(0,uv);m.SetColors(clr);m.SetTriangles(faces,0);
        m.RecalculateNormals();m.RecalculateBounds();m.UploadMeshData(true);
        return sleeveMeshes[type]=m;
    }
    Transform Sleeve(Transform parent,Vector3 p,int type,Vector3 scale){
        if(!sleeveCloth){
            sleeveCloth=new Material(Resources.Load<Shader>("Lab"));sleeveCloth.SetFloat("_Finish",2);
            sleeveMetal=new Material(sleeveCloth);sleeveMetal.SetFloat("_Finish",1);
        }
        var t=Node(type==6?"Alignment core":"Pleated sleeve",parent,p);
        t.localScale=scale;
        t.gameObject.AddComponent<MeshFilter>().sharedMesh=SleeveGeometry(type);
        t.gameObject.AddComponent<MeshRenderer>().sharedMaterial=type==6?sleeveMetal:sleeveCloth;
        return t;
    }
    // Never infer coverage from a pick or an attempted hold. Only committed
    // points extend the cover. Rebuild after pause restores the exact extent.
    void FittedDrapes(){
        int completed=Code=="S03"?int.Parse(Task.id.Substring(4))-1:15;
        for(int i=0;i<5;i++){
            int done=Clamp(completed-3*i,0,3);
            if(done==0)continue;
            bool column=i==4;
            float h=(column?1.87f:.386f)*(done/3f);
            var p=column?V(0,2.24f-.5f*h,1.315f):V(0,.07f-.5f*h,0);
            var t=Sleeve(column?robot:fore[i],p,column?5:4,
                column?V(.317f,.314f,h):V(.102f,.11f,h*.77f));
            t.localRotation=Quaternion.Euler(-90,0,0);
            fixedPieces.Add(t);
        }
    }
    void SleeveBadge(Vector3 p,string caption,float width,float height,int color,int ink){
        Block(p,V(width,height,.011f),color);
        SurfaceLabel(stations,p+V(0,0,-.0063f),caption,width-.012f,height-.006f,ink);
    }
    static string WrapName(int group)=>group==4?"中心立柱":(group+1)+" 号臂";
    static readonly float[] SleeveTravel={.61f,.39f,.80f,.47f};
    static readonly float[] SleeveDepth={.143f,.215f,.195f,.131f};
    void AnimateDrape(Spot target,float t){
        if(!fixture||!target.goal||part!=1||!carried)return;
        int cmd=Task.answer[0];
        float reach=SmoothStep(0,1,Clamp01((t-.30f)/.70f));
        float extend=cmd==1?SmoothStep(0,1,Clamp01((t-.06f)/.81f)):reach;
        float scale=Lerp(SleeveTravel[cmd],1,extend);
        float outer=.095f+.004f*Sin(PI*t);
        fixture.localScale=V(outer,outer,SleeveDepth[cmd]*scale);
        float snap=cmd==3?-.042f*Sin(PI*reach):0;
        fixture.localPosition=V(0,(cmd==0?.059f:.019f)*Sin(PI*t),snap);
        fixture.localRotation=Quaternion.Slerp(fixtureAngle,Quaternion.Inverse(carried.rotation),reach);
    }
    // Same five packs, three independently addressable points per pack.
    void DressArms(){
        int seq=int.Parse(Task.id.Substring(4))-1,group=seq/3,stage=seq%3;
        if(seq==0&&step==0&&carrying<0&&!exam)Voice(6);
        string line=(exam?"第 "+(group+1)+" 组":WrapName(group))+"   "+(stage+1)+" / 3    ";
        string pack=Package(group<4?13:14);
        CartBase();
        var origin=V(0,1.319f,-2.306f);
        var center=V(0,1.545f,-1.52f);
        bool unpack=stage==0&&step==0;
        // Rear rail clipped to both sides of the trolley, with separate posts
        // so the receiving positions remain visible over the packs.
        for(int side=-1;side<=1;side+=2){
            Block(center+V(.477f*side,-.187f,-.228f),V(.027f,.252f,.029f),MetalShade);
            Block(center+V(.477f*side,-.089f,-.075f),V(.03f,.026f,.35f),Alloy);
        }
        Block(center+V(0,-.103f,.008f),V(1.076f,.024f,.278f),Alloy);
        if(unpack){
            // Idle tags stay in place when a packet leaves its bay.
            for(int i=0;i<5;i++){
                int k=i;
                var p=origin+V((i-2)*.279f,0,0);
                var name=i<4?(i+1)+" 号臂保护套":"中心立柱包";
                SleeveBadge(p+V(0,-.124f,-.196f),WrapName(i)+(i<group?"  已用":""),.262f,.063f,
                    i<group?MetalShade:Ink,i<group?Mint:White);
                if(i<group)continue;
                if(carrying==i){
                    HoldModel(pack,.72f);
                    ReturnTo("放回"+name,p);
                    continue;
                }
                Piece(Package(i==4?14:13),p-V(0,.018f,0),.76f).localRotation=Quaternion.Euler(49,0,0);
                if(carrying<0)Add(name,p,()=>{
                    if(k!=group){Error("包装次序与当前组不符");return;}
                    carrying=k;Rebuild();
                },k==group,.132f,1.62f);
            }
            Block(center+V(0,-.085f,0),V(.93f,.013f,.253f),0xDBEEF0);
            for(int side=-1;side<=1;side+=2)Block(center+V(.215f*side,-.072f,0),V(.023f,.013f,.246f),Green);
            SleeveBadge(center+V(0,-.11f,-.131f),"保护套准备架",.488f,.071f,Ink,White);
            if(carrying<0){
                objective=line+"从台车取"+(exam?"当前组包装":group==4?"中心立柱包":(group+1)+" 号臂保护套");
                Add("准备架",center,()=>Error("手中尚无包装"),false,.32f,2.04f);
            }else{
                objective=line+"把手中物品移到后方准备架";
                Add("放到准备架",center,()=>{LogSupply(group==4?14:13,group==4?0:group);carrying=-1;step=1;Rebuild();},true,.32f,2.04f);
            }
            return;
        }
        int action=Task.answer[0],slot=Task.target;
        bool operate=part==1;
        objective=line+Task.command+"    "+(operate?(exam?"选对应点位并按住":"按住 "+(slot+1)+" 号操作点"):"选择台车前沿的操作部件");
        for(int i=0;i<Task.opts.Length;i++){
            int k=i;
            var p=origin+V((i-1.5f)*.326f,0,0);
            Tray(p,Ports[i]);
            bool held=operate&&i==action;
            if(!held){
                float r=.067f;
                Sleeve(stations,p+V(0,.006f,0),i,V(r,r,SleeveDepth[i]*SleeveTravel[i])).localRotation=Quaternion.Euler(6,-19,0);
            }
            SleeveBadge(p+V(0,-.117f,-.194f),Task.opts[i]+(held?"  ·  已取":""),.307f,.067f,held?Green:Ink,held?White:Ice);
            Add(Task.opts[i],p,()=>{
                if(operate){Error("先完成当前操作点");return;}
                if(k!=action){Error("操作与当前指令不符");return;}
                part=1;Rebuild();
            },!operate&&k==action,.135f,1.64f);
        }
        for(int j=0;j<3;j++){
            int k=j;
            var p=center+V((j-1)*.368f,0,0);
            bool done=j<stage;
            Block(p+V(0,-.019f,.115f),V(.157f,.152f,.037f),0x415968);
            Sleeve(stations,p,6,V(.093f,.093f,.22f));
            if(done){
                int cmd=tasks[index-stage+j].answer[0];
                Sleeve(stations,p,cmd,V(.095f,.095f,SleeveDepth[cmd]));
            }
            SleeveBadge(p+V(0,-.137f,-.14f),(j+1)+" 号"+(done?"  ·  完成":"  ·  待操作"),.312f,.061f,done?Green:Ink,done?Mint:White);
            Add((j+1)+" 号操作点",p,()=>{
                if(!operate){Error("尚未选择操作部件");return;}
                if(k!=slot){Error("当前点位不可接合");return;}
                LogStep("模拟组 "+(group+1)+"  ·  "+Task.command+"  ·  点位 "+(slot+1));
                Sound(2);Finish();
            },operate&&k==slot,.151f,2.03f,.34f);
        }
        if(operate){
            carried=Node("Selected practice sleeve",transform);
            var shell=Sleeve(carried,Vector3.zero,action,V(.095f,.095f,SleeveDepth[action]*SleeveTravel[action]));
            shell.localRotation=Quaternion.Euler(7,-31,0);
            SetFixture(shell);Follow();
        }
    }
}
