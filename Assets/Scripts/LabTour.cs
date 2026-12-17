using System;
using System.IO;
using System.Collections;
using UnityEngine;
using UnityEngine.UI;
using static PanelUI;
using static LabAssets;

public sealed partial class NursingLab {
    [Serializable] class Location { public float x,z,w,d; public string name;
        public bool Near(float px,float pz,float margin=0)=>Mathf.Abs(x-px)<w*.5f+margin && Mathf.Abs(z-pz)<d*.5f+margin;
    }
    [Serializable] class PlacedPart {public string key;public float x,y,z,sx,sz,rx,ry; public int i;}
    [Serializable] class TourData {public Location[] rooms,blocks;public PlacedPart[] parts;}
    TourData tour;
    bool photoMode;
    Transform roof;
    readonly System.Collections.Generic.List<GameObject> canopies=new System.Collections.Generic.List<GameObject>();
    Text roomTitle,tipTour;
    bool overview;
    RectTransform locator;
    Transform[] zoneNodes;
    void StartTour(){
        ResetStock();ClearArea();sound.Stop();ui.Clear();page=Page.Tour;
        player.SetLock(false);room=Node("手术中心",transform);
        if(tour==null)tour=JsonUtility.FromJson<TourData>(Resources.Load<TextAsset>("floorplan").text);
        zoneNodes=new Transform[tour.rooms.Length];
        for(int j=0;j<zoneNodes.Length;j++)zoneNodes[j]=Node(tour.rooms[j].name,room);
        canopies.Clear();
        foreach(var el in tour.parts){
            string key=el.key;
            if(key=="pkgShelves")continue;
            var parent=el.i<0?room:zoneNodes[el.i];
            string roleName=key.StartsWith("trainer")?"trainer":key.StartsWith("issue")?"issue":
                key.StartsWith("doctor")?"doctor":key.StartsWith("nurse")?"nurse":null;
            bool staff=roleName!=null&&
                (key==roleName+"Body"||key==roleName+"Head"||key==roleName+"L"||key==roleName+"R");
            if(staff&&!key.EndsWith("Body"))continue;
            if(el.i==6&&(key.StartsWith("pkgM")||key.Length==4&&key.StartsWith("M")))
                key="st9"+key.Substring(key.Length-4);
            Transform t=staff||key=="stock"?Node(key,parent,V(el.x,el.y,el.z)):assets.Piece(key,parent,V(el.x,el.y,el.z));
            if(staff){
                bool lead=roleName=="trainer",desk=roleName=="issue",doc=roleName=="doctor";
                Vector3 feet=lead?V(-.479f,0,-1.15f):desk?V(1.187f,0,2.58f):doc?V(2.125f,0,.86f):V(-2.47f,0,-.1f);
                var member=SpawnStaff(roleName,feet,lead?147:desk?180:doc?-128:126,0,t);
                // Keep human proportions when a room is compressed to the tour plan.
                member.chest.parent.localScale=new Vector3(1/el.sx,1,1/el.sz)*member.chest.parent.localScale.y;
            }
            if(key=="stock"){
                FinishShelves(assets.Piece("st9Room",t));
                FinishShelves(assets.Piece("st9Cart",t,V(.26f,0,.28f)));
                assets.Piece("st9Reader",t,V(-.201f,1.324f,.293f));
            }
            t.localRotation=Quaternion.Euler(el.rx,el.ry,0);
            t.localScale=V(el.sx,1,el.sz);
            if(el.key=="airCanopy")canopies.Add(t.gameObject);
            if(el.key=="roof")roof=t;
        }
        player.uniform=false;
        Shader.SetGlobalFloat("_WalkLevel",1);
        if(probe)probe.Roam();
        Shader.SetGlobalFloat("_StudioOR",0);
        if(!player.vr){floorRoute??=new FloorRoute(this);floorRoute.PrepareTour();}
        TourJump(0);
        TourPanel();
    }
    UnityEngine.UI.Image[] roomRects;
    RectTransform compass;
    void TourPanel(){
        ui.Clear();
        ui.Panel(24,20,306,55,Night,.94f);
        ui.Icon(Glyph.Pin,38,33,30,Mint);
        roomTitle=ui.Label("",81,23,240,47,20,White,true);
        var exit=ui.Tile(1090,20,164,49,LeaveTour,Night,.95f);
        ui.Icon(Glyph.Home,14,11,26,Mint,exit);
        ui.Label("返回大厅",51,0,105,48,18,White,false,TextAnchor.MiddleLeft,exit);
        ui.Panel(21,531,219,166,Night,.95f);
        roomRects=new UnityEngine.UI.Image[tour.rooms.Length];
        for(int i=0;i<tour.rooms.Length;i++){
            var r=tour.rooms[i];
            float x=33+r.x*6.26f,z=676-r.z*6.26f,w=r.w*6.26f,h=r.d*6.26f;
            roomRects[i]=ui.Round(x-w/2,z-h/2,w-2,h-2,Slate,1,null,4);
            ui.Label(r.name.Contains("更衣")?"更衣":r.name.Contains("手术")?"手术":r.name.Substring(0,2),x-w/2,z-h/2,w-1,h-2,14,White,false,Mid);
        }
        locator=ui.Round(0,0,12,12,Night).rectTransform;
        ui.Round(2,2,8,8,Amber,1,locator);
        compass=ui.Icon(Glyph.More,-6,-6,24,Amber,locator).rectTransform;
        compass.pivot=new Vector2(.5f,.5f);compass.anchoredPosition=new Vector2(6,-6);
        ui.Panel(257,603,995,94,Night,.939f);
        ui.Icon(Glyph.Mouse,277,614,22,Mint);
        tipTour=ui.Label("",309,606,920,36,16,Ice);
        string[] names={"入口","换鞋区","更衣间","无菌室","手术室","走廊","俯瞰"};
        int count=player.vr?6:7;
        float width=966f/count;
        for(int j=0;j<count;j++){
            int id=j;
            var shortcut=ui.Tile(272+j*width,645,width-8,41,()=>TourJump(id),Slate,.87f,true);
            ui.Tag((j+1).ToString(),10,9,25,Mint,shortcut);
            ui.Label(names[j],42,0,width-52,40,16,White,false,Mid,shortcut);
        }
        ui.CursorMark();UpdateTour();
    }
    void LeaveTour(){
        overview=false;
        Shader.SetGlobalFloat("_WalkLevel",0);
        player.eye.orthographic=false;player.eye.fieldOfView=65;
        player.Place(V(0,0,0),V(0,1.62f,1));Home();
    }
    void TourJump(int id){
        if(player.vr&&id==6)return;
        CancelWalk();
        overview=id==6;
        roof.gameObject.SetActive(!overview);
        foreach(var canopy in canopies)canopy.SetActive(!overview);
        player.eye.orthographic=false;
        gaitVelocity=Vector3.zero;speed=0;
        if(overview){
            player.eye.orthographicSize=Mathf.Max(13.1f,17f/player.eye.aspect);
            player.Place(V(15.285f,25.4f,8.34f),V(15.285f,0,10.11f));
            player.eye.transform.localRotation=Quaternion.Euler(90f,0,0);
        }else{
            var start=new[]{V(11.3f,0,.34f),V(12.78f,0,3.264f),V(17.559f,0,4.51f),V(19.91f,0,13.632f),V(25.12f,0,8.783f),V(21.25f,0,11.22f)};
            var look=new[]{V(11.3f,1.07f,2.5f),V(10.4f,1.024f,7.82f),V(19.2f,1.35f,8.09f),V(17.964f,1.063f,18.085f),V(26.68f,1.499f,5.21f),V(7,1.37f,11.47f)};
            player.Place(start[id],look[id]);
        }
        UpdateTour();
    }
    // One metre bins keep a click search local without changing any authored collision margins.
    const int Columns=31,Rows=20;
    const float FloorPadding=.205f;
    System.Collections.Generic.List<Location>[] blockBins;
    Location[] indexedBlocks;
    void IndexTour(){
        indexedBlocks=tour.blocks;
        blockBins=new System.Collections.Generic.List<Location>[Columns*Rows];
        foreach(var block in indexedBlocks){
            float dx=block.w*.5f+FloorPadding,dz=block.d*.5f+FloorPadding;
            int left=Mathf.Max(0,Mathf.FloorToInt(block.x-dx)),right=Mathf.Min(Columns-1,Mathf.FloorToInt(block.x+dx));
            int bottom=Mathf.Max(0,Mathf.FloorToInt(block.z-dz)),top=Mathf.Min(Rows-1,Mathf.FloorToInt(block.z+dz));
            for(int x=left;x<=right;x++)for(int z=bottom;z<=top;z++){
                int cell=x+z*Columns;
                if(blockBins[cell]==null)blockBins[cell]=new System.Collections.Generic.List<Location>();
                blockBins[cell].Add(block);
            }
        }
    }
    bool TourClear(float x,float z){
        if(x<.24f||z<.24f||x>30.33f||z>19.94f)return false;
        if(indexedBlocks!=tour.blocks)IndexTour();
        var local=blockBins[(int)x+(int)z*Columns];
        if(local!=null)foreach(var r in local)if(r.Near(x,z,FloorPadding))return false;
        return true;
    }
    void UpdateTour(){
        Vector3 a=player.position;
        bool inHall=a.z<2.77f||Mathf.Abs(a.z-11.322f)<1.532f;
        string label=a.z<2.7f?"麻醉手术部入口":"洁净走廊";
        for(int i=0;i<tour.rooms.Length;i++){
            var r=tour.rooms[i];
            bool inside=r.Near(a.x,a.z)&&!overview;
            if(inside)label=r.name;
            if(roomTitle&&roomRects[i])roomRects[i].color=Tint(inside?Green:Slate);
            bool visible=overview||r.Near(a.x,a.z,inHall?8.5f:4.1f);
            if(zoneNodes[i].gameObject.activeSelf!=visible)zoneNodes[i].gameObject.SetActive(visible);
        }
        if(!roomTitle)return;
        roomTitle.text=overview?"楼层总览    /    8 间":label;
        locator.gameObject.SetActive(!overview);
        locator.anchoredPosition=new Vector2(27+a.x*6.26f,-670+a.z*6.26f);
        if(compass)compass.localRotation=Quaternion.Euler(0,0,90-player.heading);
        bool cross=CanCross(a);
        tipTour.text=overview?"按 1 至 6 或点击下方地点返回第一人称":HasWalkNote?WalkCaption:cross?(player.vr?"按扳机跨过矮柜":"靠近矮柜   /   按 E 跨过换鞋区"):player.vr?"左摇杆行走    右摇杆转向    扳机切换地点    B 返回":"左键点地行走     WASD 接管     右键转向     Shift 快走     靠近矮柜按 E 跨过";
    }
    bool CanCross(Vector3 a)=>a.x>8.41f&&a.x<13.03f&&Mathf.Abs(a.z-5.28f)<1.525f;
    void TourTick(){
        player.Read(!overview);
        if(player.back){LeaveTour();return;}
        bool over=ui.Handle();if(page!=Page.Tour)return;
        if(player.vr)player.Beam(ui.rayLength);
        for(int i=0;i<7;i++)if(LabInput.GetKeyDown(KeyCode.Alpha1+i)){TourJump(i);return;}
        if(!overview){
            Walk();
            if(!over&&!player.vr&&player.down)PointerWalk();
            var a=player.position;
            if(!over&&(player.vr?player.down:LabInput.GetKeyDown(KeyCode.E))&&CanCross(a)){
                CancelWalk();
                float sign=a.z>5.28f?-1:1;
                var feet=V(Mathf.Clamp(a.x,8.92f,12.98f),0,5.28f+sign*.89f);
                player.Place(feet,feet+V(0,1.52f,sign));Sound(0);
            }
        }
        UpdateTour();
    }
    IEnumerator TourCheck(){
        dry=true;photoMode=true;Directory.CreateDirectory(CaptureDir);
        StartTour();yield return null;
        for(int j=0;j<7;j++){
            TourJump(j);yield return null;yield return null;
            Debug.Log("TOUR "+j+" "+roomTitle.text+" clear="+(overview||TourClear(player.position.x,player.position.z)));
            yield return Capture("tour"+j);
        }
        TourJump(0);ui.Clear();yield return null;
        for(int i=0;i<7;i++){
            TourJump(i);yield return null;yield return Capture("space"+i);
        }
        LeaveTour();yield return null;
        Begin("S");NextPrep();NextPrep();placedPair=true;Rebuild();NextPrep();NextPrep();
        ui.Clear();player.Place(V(-2.36f,0,.37f),V(.12f,1.21f,2.44f));
        yield return null;yield return Capture("counter");
        Home();Begin("S","S01");ui.Clear();player.Place(V(2.08f,0,-2.162f),V(-1.112f,1.061f,1.745f));yield return null;yield return Capture("racks");
        player.Place(V(-2.09f,0,-.488f),V(-2.37f,1.422f,1.68f));yield return null;yield return Capture("packages");
        Home();Begin("S","S02");ui.Clear();player.Place(V(2.54f,0,-.216f),V(2.54f,.952f,.54f));yield return null;yield return Capture("samples");
        Home();Begin("S","S04");ui.Clear();player.Place(V(-3.4f,0,-3.79f),V(.18f,1.46f,-.197f));yield return null;yield return Capture("surgery");
        Debug.Log("TOUR COMPLETE");Application.Quit();
    }
}
