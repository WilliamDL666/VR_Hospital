using System;
using System.Collections.Generic;
using UnityEngine;
using UnityEngine.UI;
using static LabAssets;

public sealed partial class PanelUI {
    public const int Ink=0x102737, Green=0x007E75, Mint=0x79F5E2, Ice=0xEFF6F7, White=0xFFFFFF, Amber=0xFFCE78;
    public const TextAnchor Mid=TextAnchor.MiddleCenter;
    const TextAnchor Left=TextAnchor.MiddleLeft;
    public sealed class Key {
        public Rect area;
        public Image surface;
        public int color;
        public float alpha,press;
        public Image edge;
        public bool flat;
        public Action run;
    }
    readonly List<Key> keys=new List<Key>();
    readonly Viewer player;
    readonly RectTransform canvas;
    readonly Material overlay;
    readonly Font font;
    RectTransform root, dot;
    int focus=-1;
    bool tabbing;
    Vector3 lastMouse;
    public Vector2 pointer;
    public float rayLength;
    public PanelUI(Viewer viewer){
        player=viewer;
        var go=new GameObject("Interface",typeof(RectTransform),typeof(Canvas));var cv=go.GetComponent<Canvas>();
        cv.renderMode=RenderMode.WorldSpace;cv.worldCamera=viewer.eye;cv.sortingOrder=200;
        canvas=(RectTransform)go.transform;canvas.SetParent(viewer.eye.transform,false);canvas.sizeDelta=new Vector2(1280,720);
        canvas.localPosition=Vector3.forward*(viewer.vr?1.65f:.67f);
        overlay=new Material(Resources.Load<Shader>("HUD"));
        font=Resources.Load<Font>("LabCJK");
        if(!font)font=Font.CreateDynamicFontFromOSFont(new[]{"Microsoft YaHei UI","Microsoft YaHei","Noto Sans CJK SC","SimHei","SimSun","Arial"},36);
        BuildMaterials();Frame();
    }
    public void Frame(){
        float scale=player.vr?.00186f:2*canvas.localPosition.z*Mathf.Tan(player.eye.fieldOfView*.5f*Mathf.Deg2Rad)/720*Mathf.Min(1,player.eye.aspect*720f/1280);
        canvas.localScale=Vector3.one*scale;
    }
    static RectTransform RectNode(Transform parent,string tag,float x,float y,float w,float h){
        var r=(RectTransform)new GameObject(tag,typeof(RectTransform)).transform;r.gameObject.layer=28;r.SetParent(parent,false);
        r.anchorMin=r.anchorMax=r.pivot=new Vector2(0,1);r.anchoredPosition=new Vector2(x,-y);r.sizeDelta=new Vector2(w,h);return r;
    }
    public void Clear(){
        if(root){root.gameObject.SetActive(false);UnityEngine.Object.Destroy(root.gameObject);}
        keys.Clear();choiceStart=choiceCount=0;blockers.Clear();enter=null;focus=-1;tabbing=false;dot=null;root=RectNode(canvas,"Panel",0,0,1280,720);
    }
    public Image Box(float x,float y,float w,float h,int c,float alpha=1,Transform parent=null){
        var i=RectNode(parent?parent:root,"Fill",x,y,w,h).gameObject.AddComponent<Image>();
        i.color=Tint(c,alpha);i.material=overlay;i.raycastTarget=false;return i;
    }
    public void Picture(Texture tex,float x,float y,float w,float h){
        var image=RectNode(root,"Picture",x,y,w,h).gameObject.AddComponent<RawImage>();
        image.texture=tex;image.material=overlay;image.raycastTarget=false;
    }
    public Text Label(string label,float x,float y,float w,float h,int size,int color=White,bool bold=false,TextAnchor align=Left,Transform parent=null){
        var tx=RectNode(parent?parent:root,"Label",x,y,w,h).gameObject.AddComponent<Text>();
        // Higher glyph density keeps CJK strokes crisp at fractional desktop and VR scales.
        int density=2;
        tx.rectTransform.sizeDelta*=density;
        tx.rectTransform.localScale=Vector3.one/density;
        tx.font=font;tx.fontSize=size*density;tx.color=Tint(color);tx.text=label;tx.supportRichText=false;
        tx.fontStyle=bold?FontStyle.Bold:FontStyle.Normal;tx.alignment=align;tx.material=overlay;tx.raycastTarget=false;
        tx.resizeTextForBestFit=true;tx.resizeTextMinSize=Mathf.Min(size,12)*density;tx.resizeTextMaxSize=size*density;
        tx.horizontalOverflow=HorizontalWrapMode.Wrap;tx.verticalOverflow=VerticalWrapMode.Truncate;return tx;
    }
    public void Button(string value,float x,float y,float w,float h,Action cb,int color=White,int size=21){
        bool dark=color==Green||color==Ink;
        var face=Tile(x,y,w,h,cb,color,1,false);
        Label(value,7,-1,w-14,h,size>=21?size-1:size,dark?White:Ink,color==Green,Mid,face);
    }
    public void CursorMark(){
        dot=Round(639,359,13,13,Ink,.92f).rectTransform;Round(2,2,9,9,Mint,1,dot);dot.gameObject.SetActive(false);
    }
    // Exercise the same button delegates during the unattended desktop smoke test.
    int choiceStart,choiceCount;
    public void StartChoices(int count){choiceStart=keys.Count;choiceCount=count;}
    public bool ChooseDigit(){
        for(int i=0;i<choiceCount&&i<9;i++){
            if(!LabInput.GetKeyDown(KeyCode.Alpha1+i)&&!LabInput.GetKeyDown(KeyCode.Keypad1+i))continue;
            keys[choiceStart+i].run();return true;
        }
        return false;
    }
    internal void TestChoice(int choice){keys[choiceStart+choice].run();}
    public void SetTextPos(RectTransform element,Vector3 pos){
        Vector3 p=player.eye.transform.InverseTransformPoint(pos);float z=canvas.localPosition.z;
        var v=new Vector2(p.x,p.y)*z/Mathf.Max(p.z,.02f)/canvas.localScale.x;
        bool behind=p.z<0;
        if(behind)v=new Vector2(p.x>=0?554:-554,0);
        var size=element.sizeDelta;
        element.anchoredPosition=new Vector2(Mathf.Clamp(640+v.x-size.x*.5f,28,1252-size.x),-Mathf.Clamp(360-v.y-size.y*.5f,120,562));
    }
    public bool Handle(){
        Frame();
        var ray=player.aim;var pl=new Plane(-canvas.forward,canvas.position);bool on=pl.Raycast(ray,out rayLength);
        Vector3 v=canvas.InverseTransformPoint(ray.GetPoint(rayLength));pointer=new Vector2(v.x+640,360-v.y);
        if(player.vr||lastMouse!=LabInput.mousePosition)tabbing=false;lastMouse=LabInput.mousePosition;
        if(LabInput.GetKeyDown(KeyCode.Tab)&&keys.Count>0){tabbing=true;focus=(focus+1)%keys.Count;}
        if(!tabbing){focus=-1;if(on)for(int i=0;i<keys.Count;i++)if(keys[i].area.Contains(pointer))focus=i;}
        if(dot){dot.gameObject.SetActive(player.vr&&player.tracked[player.hand]&&on&&pointer.x>0&&pointer.x<1280&&pointer.y>0&&pointer.y<720);
            dot.anchoredPosition=new Vector2(pointer.x-6,-pointer.y+6);}
        for(int i=0;i<keys.Count;i++){
            var k=keys[i];bool over=focus==i;
            var baseTone=Tint(k.color,k.alpha);
            var onTone=k.flat?Tint(Mint,.16f):Color.Lerp(baseTone,Tint(Mint),k.color==Green?.12f:.19f);
            k.surface.color=over?onTone:baseTone;
            if(k.edge)k.edge.color=over?Tint(Mint):Tint(White,.28f);
            float depth=over&&player.held?3:0;
            if(k.press!=depth){
                k.press=depth>0?depth:Mathf.MoveTowards(k.press,0,Time.unscaledDeltaTime*40);
                k.surface.rectTransform.anchoredPosition=new Vector2(k.area.x,-k.area.y-k.press);
            }
        }
        bool confirm=LabInput.GetKeyDown(KeyCode.Return);
        if(enter!=null&&!tabbing&&(confirm||LabInput.GetKeyDown(KeyCode.Space))){enter();return true;}
        if(focus<0)return false;
        if(player.down||confirm){player.Vibrate();keys[focus].run();}
        return true;
    }
}
