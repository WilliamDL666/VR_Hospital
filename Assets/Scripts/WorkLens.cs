using UnityEngine;
using UnityEngine.UI;
using static PanelUI;
using static LabAssets;

public sealed partial class NursingLab {
    Font printedFont;
    Material engraving;
    void RefreshLetters(Font f){
        if(f==printedFont&&engraving)engraving.mainTexture=f.material.mainTexture;
    }
    void SurfaceLabel(Transform parent,Vector3 pos,string caption,float width,float height,int ink){
        if(!printedFont)printedFont=Resources.Load<Font>("LabCJK");
        var board=Node("Marking "+caption,parent,pos-Vector3.forward*.0015f);
        var text=board.gameObject.AddComponent<TextMesh>();
        text.font=printedFont;text.anchor=TextAnchor.MiddleCenter;text.alignment=TextAlignment.Center;
        text.fontSize=56;text.characterSize=.1f;text.fontStyle=FontStyle.Bold;
        text.color=Tint(ink);text.richText=false;
        var mesh=board.GetComponent<MeshRenderer>();
        if(!engraving){
            engraving=new Material(Resources.Load<Shader>("Engrave"));
            RefreshLetters(printedFont);Font.textureRebuilt+=RefreshLetters;
        }
        mesh.sharedMaterial=engraving;
        mesh.shadowCastingMode=UnityEngine.Rendering.ShadowCastingMode.Off;
        text.text=caption;
        float units=0;foreach(char ch in caption)units+=ch>255?1f:ch==' '?.32f:.65f;
        board.localScale=Vector3.one*Mathf.Min(width/units,height)/.56f;
    }
    const int ScreenLayer=28;
    Camera closeCamera;
    RenderTexture closeView;
    bool foldedLens,wireLensOpen;
    static readonly Rect Monitor=new Rect(909,129,338,208);
    RectTransform closeRoot,stroke;
    Text closeStatus;
    Image stateBar;
    Spot macroSpot;
    RectTransform actionMarker;
    bool lastLayer;
    void SetLens(){
        if(closeCamera)return;
        var go=Node("Training detail camera",transform);
        closeCamera=go.gameObject.AddComponent<Camera>();
        closeCamera.enabled=false;closeCamera.stereoTargetEye=StereoTargetEyeMask.None;
        closeCamera.clearFlags=CameraClearFlags.SolidColor;closeCamera.backgroundColor=Tint(Slate);
        closeCamera.nearClipPlane=.012f;closeCamera.farClipPlane=3.37f;
        closeCamera.orthographic=true;closeCamera.allowHDR=false;
        closeCamera.cullingMask=player.eye.cullingMask&~(1<<ScreenLayer);
        closeView=new RenderTexture(676,416,24,RenderTextureFormat.ARGB32){antiAliasing=2,name="Live instrument view"};
        closeView.Create();closeCamera.targetTexture=closeView;
        if(!lastLayer){
            foreach(var t in player.eye.GetComponentsInChildren<Transform>(true))
                if(t!=player.eye.transform&&t.name!="Training detail camera")t.gameObject.layer=ScreenLayer;
            lastLayer=true;
        }
    }
    void CloseLens(){
        Font.textureRebuilt-=RefreshLetters;
        if(engraving)Destroy(engraving);
        ReleaseEnergyArt();
        foreach(var paint in vi9Finishes.Values)if(paint)Destroy(paint);
        vi9Finishes.Clear();
        foreach(var hose in hoses)hose?.Release();


        if(closeCamera)closeCamera.targetTexture=null;
        if(closeView){closeView.Release();Destroy(closeView);}
    }
    void LensToggle(){
        if(page!=Page.Work||busy||IsMoving||travel||exam||!macroSpotActive)return;
        if(Task?.kind=="wire")wireLensOpen=!wireLensOpen;else foldedLens=!foldedLens;EndDwell();requireRelease=true;
        RefreshAid();
    }
    void RefreshAid(){
        if(!macroSpotActive||player.vr||exam)return;
        // These tasks have no quiz buttons, so a HUD refresh can leave physical state intact.
        string phaseHeading=heading.text,taskCaption=guide.text,tips=subnote.text;
        Hud();heading.text=phaseHeading;guide.text=taskCaption;subnote.text=tips;
        ui.Box(30,101,880,2,Slate);ui.Box(30,101,880f*index/tasks.Length,2,Mint);
        focusRing.gameObject.SetActive(Hint!=null);
        if(Hint!=null)ui.SetTextPos(focusRing.rectTransform,Hint.pos+Vector3.up*.06f);
        Hints();WorkAid();
    }
    bool macroSpotActive=>Task!=null&&!AtDoor&&(Code=="S04"||Code=="S03"||Code=="C03"||Code=="C02"||Task.kind=="exchange");
    int visionFocus,visionPhase=-1;
    void VisionOptics(){
        ui.Panel(901,478,354,53,Night,.97f);
        string[] names={"跟随","上层触控","下层触控","监视器"};
        for(int i=0;i<names.Length;i++){
            int k=i;
            var key=ui.Tile(908+86*i,485,82,39,()=>{
                if(busy||IsMoving||travel)return;
                visionFocus=k;EndDwell();requireRelease=true;RefreshAid();
            },i==visionFocus?Mint:Slate);
            ui.Label(names[i],0,0,82,39,15,i==visionFocus?Ink:White,true,Mid,key);
        }
    }
    void WorkAid(){
        macroSpot=null;closeRoot=null;stroke=null;closeStatus=null;
        if(player.vr||exam||!macroSpotActive||Best==null)return;
        var t=Hint;
        string kind=Task.kind;
        bool load=carrying>=0;
        bool wire=kind=="wire",wrap=kind=="drape";
        int viewKey=wire?Task.answer[0]*8+step*2+(load?1:0):-1;
        if(visionPhase!=viewKey||recalling){visionFocus=0;visionPhase=viewKey;}
        bool latch=!wrap&&!wire&&part==1;
        bool panel=kind=="motion"||kind=="calibrate"||kind=="hold";
        bool change=kind=="exchange"&&step<2;
        int phase=wire?(step==3?2:load?1:0):wrap?(part==1?1:0):change?step:latch?2:load?1:0;
        string[] stages=wire?(Task.answer[0]==4?new[]{"取插头","接入","确认画面"}:new[]{"取插头","接入"}):wrap?new[]{"取操作件","操作点"}:change?new[]{"取下","回收"}:
            kind=="dock"?new[]{"启用","对接","固定"}:new[]{"取件","对位","固定"};
        if(wrap&&t.name.Contains("包")||wrap&&t.name.Contains("套")&&t.name!="套入")stages=new[]{"取包","上架"};
        if(wrap&&t.name=="放到准备架"){phase=1;stages=new[]{"取包","上架"};}
        if(panel){phase=kind=="hold"||kind=="motion"&&Task.answer[0]==1?1:0;stages=kind=="motion"?new[]{"大臂","小臂"}:new[]{"照明","定位"};}
        string title=kind=="assembly"?"组件 "+(step+1)+" / 3":kind=="dock"?"臂对接":kind=="mount"?"器械安装":kind=="scope"?"内窥镜":kind=="guard"?"尖端保护":change?"器械更换":panel?"控制台":wire?Task.opts[Task.answer[0]]:wrap?"保护套":"换装";
        if(PortPhase){stages=new[]{"取鞘卡","腹部就位"};phase=carrying<0?0:1;title="鞘卡 "+(PlacedPorts+1)+" / "+PortCount;}
        if(kind=="armset"){stages=new[]{"选择臂号","确认组合"};phase=selections.Count==3?1:0;title="选择机械臂";}
        if(recalling){
            load=false;latch=false;
            title="归还物品";phase=0;stages=new[]{"放回原位","恢复任务"};
        }
        var tile=ui.Tile(901,83,354,44,LensToggle,Night,.96f,true);
        ui.Label(title,13,0,116,44,16,Mint,true,TextAnchor.MiddleLeft,tile);
        bool tucked=wire?!wireLensOpen:foldedLens;
        ui.Label(tucked?"展开近景    V":"收起近景    V",172,0,163,44,15,Ice,false,TextAnchor.MiddleRight,tile);
        if(Code=="S04"){
            int seq=int.Parse(Task.id.Substring(4));
            string caption=PortPhase?"腹部置入鞘卡":kind=="armset"?"选择臂号":kind=="assembly"?"组装组件":kind=="dock"?"机械臂对接":kind=="scope"?"内窥镜安装":kind=="calibrate"?"照明":kind=="hold"?"定位":kind=="guard"?"尖端保护":"器械安装";
            ui.Round(653,64,242,35,Night,.94f);
            ui.Label(seq.ToString("00")+(Renal?" / 11":" / 12"),660,64,76,35,15,Mint,true,Mid);
            ui.Label(caption,741,64,146,35,15,White,true,Mid);
        }
        if(tucked)return;
        SetLens();
        macroSpot=t;
        closeRoot=ui.Panel(901,124,354,350,Night,.97f).rectTransform;
        ui.Picture(closeView,Monitor.x,Monitor.y,Monitor.width,Monitor.height);
        float len=330f/stages.Length;
        for(int i=0;i<stages.Length;i++){
            float x=913+i*len;
            ui.Round(x,347,len-4,30,i==phase?Mint:i<phase?Pine:Slate,1,null,6);
            ui.Label((i<phase?"✓ ":"")+stages[i],x,346,len-4,31,15,i==phase?Night:i<phase?Mint:Muted,true,Mid);
        }
        if(wire&&!recalling)VisionOptics();
        string viewCaption=wire&&visionFocus>0?new[]{"","上层主机    /    模拟触控","气腹主机    /    模拟触控","监视器    /    信号预览"}[visionFocus]:t.name;
        ui.Label(viewCaption,916,382,318,36,20,White,true);
        closeStatus=ui.Label("",916,418,322,37,16,Muted);
        ui.Round(916,458,319,5,Slate);
        stateBar=ui.Round(916,458,0,5,Mint);stroke=stateBar.rectTransform;
        Vector3 aim=t.pos;
        float span=.126f;
        var v=V(-.21f,.18f,-1);
        if(wire){
            span=load?.112f:.143f;
            v=Vector3.back;
            if(visionFocus==1){span=.153f;aim=EnergyFace+V(-.008f,.004f,0);}
            else if(visionFocus==2){span=.096f;aim=FlowFace+V(-.015f,0,0);}
            else if(visionFocus==3||step==3&&FeedReady){span=.215f;aim=MonitorFace;}
            else if(step>=2){
                int key=tower.power?3:0;
                span=key==3?.149f:key==4?.159f:.162f;
                aim=key==3?FlowFace:key==4?CameraFace:EnergyFace;
            }
            else if(!load){span=.111f;aim+=V(.013f,-.023f,0);}
        }else if(kind=="calibrate"||kind=="hold"){aim=ScopePanel+V(0,.012f,-.103f);span=.154f;v=V(-.08f,.035f,-1);}
        else if(panel){span=.178f;v=V(.15f,.07f,-1);}
        else if(PortPhase&&load){span=.171f;v=V(-.19f,1f,-.5f);aim=V(0,1.325f,-.645f);}
        else if(kind=="armset"){span=selections.Count==3?.177f:.13f;v=V(-.16f,.11f,-1);}
        else if(wrap){span=.186f;v=V(-.18f,.39f,-1);aim.y-=.035f;}
        else if(latch||load||kind=="exchange"&&step==0){
            span=LongTool(kind)?.216f:.169f;v=V(-.33f,.16f,-1);
            if(latch)aim-=V(.069f,-.041f,-.075f);
            if(kind=="guard"){aim.x+=.062f;v=V(-.08f,.21f,-1);span=.14f;}
            if(kind=="assembly"){v=V(-.60f,.16f,-1);span=.183f;}
            if(LongTool(kind))aim.y-=.079f;
        }else if(kind=="dock"){span=.13f;v=V(-.18f,.115f,-1);}
        else{
            v=V(-.10f,.72f,-1);span=.151f;aim.y-=.059f;
        }
        closeCamera.orthographicSize=span;
        closeCamera.transform.position=aim+v.normalized*(wire?.293f:.424f);
        closeCamera.transform.LookAt(aim);
        closeCamera.aspect=Monitor.width/Monitor.height;
        actionMarker=null;
        if(!recalling&&(latch||wire&&step<3&&visionFocus==0)){
            var c=closeCamera.WorldToViewportPoint(t.pos+V(0,0,latch?-.019f:-.033f));
            float mx=Monitor.x+c.x*Monitor.width,my=Monitor.y+(1-c.y)*Monitor.height;
            var marker=ui.Box(mx-23,my-23,46,46,Night,0);
            actionMarker=marker.rectTransform;actionMarker.pivot=new Vector2(.5f,.5f);
            actionMarker.anchoredPosition=new Vector2(mx,-my);
            for(int j=0;j<4;j++){
                int x=j%2==0?0:44,y=j<2?0:44;
                int color=latch?Amber:Mint;
                ui.Box(x==0?0:36,y,10,2,color,1,actionMarker);
                ui.Box(x,y==0?0:36,2,10,color,1,actionMarker);
            }
        }
        lastDetailFrame=-100;
        DetailTick();
    }
    int lastDetailFrame;
    bool ThroughLens(out Ray ray){
        ray=player.aim;
        if(!closeRoot||!closeCamera||macroSpot==null||player.locked||page!=Page.Work||!Monitor.Contains(ui.pointer))return false;
        float x=(ui.pointer.x-Monitor.x)/Monitor.width,y=1-(ui.pointer.y-Monitor.y)/Monitor.height;
        ray=closeCamera.ViewportPointToRay(V(x,y,0));return true;
    }
    void DetailTick(){
        if(page==Page.Work)TickVisionTimer();
        if(page!=Page.Work||!closeRoot||!closeCamera||macroSpot==null||!closeStatus)return;
        bool near=CanOperate(macroSpot);
        bool longPress=dwellSeconds.TryGetValue(macroSpot,out float hold);
        bool moving=IsMoving;
        if(actionMarker)actionMarker.localScale=Vector3.one*(Task?.kind=="wire"&&step==3?.66f:1f)*(1+.045f*Mathf.Sin(Time.time*4));
        bool pressing=pressedSpot==macroSpot&&longPress;
        if(latchRotor&&!moving)latchRotor.localRotation=Quaternion.Euler(0,0,pressing?61.2f*Mathf.Clamp01(holdTime/hold):0);
        string status=busy?"等待机械臂停止":moving?"操作中    "+active.name:travel||FloorWalking?"正在靠近操作位置":!near?"先走近设备    /    G 辅助到站":
          pressing?"保持按住    "+Mathf.Min(100,Mathf.RoundToInt(100*holdTime/hold))+"%":
          longPress?"对准后按住左键或 E   "+hold.ToString("0.##")+" 秒":"点击近景中的实物或对准后按 E";
        if(closeStatus.text!=status)closeStatus.text=status;
        float f=moving?act:pressing?Mathf.Clamp01(holdTime/hold):0;
        stroke.sizeDelta=new Vector2(f*319,5);
        stateBar.color=Tint(pressing?Amber:Mint);
        // Static stands do not need a second render on every frame.
        if(lastDetailFrame<0||moving||busy||pressing||Time.frameCount-lastDetailFrame>=6){
            lastDetailFrame=Time.frameCount;
            Canvas.ForceUpdateCanvases();closeCamera.Render();
        }
    }
}
