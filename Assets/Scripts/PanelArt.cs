using System;
using System.Collections.Generic;
using UnityEngine;
using UnityEngine.UI;
using static LabAssets;

// Field Manual / clinical. All coordinates refer to the same 1280 x 720 safe area.
public sealed partial class PanelUI {
    public const int Night=0x152E3C, Slate=0x214655, Muted=0xBCD0DA, Pine=0x004F4B,
        Grey=0x496476, Line=0xD2E2E7, SoftGreen=0xC8F9ED, Alert=0xA83448;
    public enum Glyph { Mark,Play,Sound,Mute,Help,Exit,History,Map,Arrow,Go,Check,Flip,
        Scrub,Coat,Pin,List,Cart,Eye,Pause,More,Back,Focus,Mouse,Cube,Home,Grid,Minus,Plus,Aim,Restart,Info,Monitor }
    Sprite corner;
    Texture2D atlas,shade;
    readonly List<RectTransform> blockers=new List<RectTransform>();
    Action enter;
    public void Primary(Action run){enter=run;}
    void BuildMaterials(){
        atlas=Resources.Load<Texture2D>("ClinicGlyphs");
        // A single antialiased 9-slice is shared by every panel, key and focus outline.
        var tex=new Texture2D(48,48,TextureFormat.RGBA32,false){wrapMode=TextureWrapMode.Clamp};
        for(int y=0;y<48;y++)for(int x=0;x<48;x++){
            float u=Mathf.Max(0,Mathf.Abs(x-23.5f)-4);
            float v=Mathf.Max(0,Mathf.Abs(y-23.5f)-4);
            tex.SetPixel(x,y,new Color(1,1,1,Mathf.Clamp01(20-Mathf.Sqrt(u*u+v*v))));
        }
        tex.Apply(false,true);
        corner=Sprite.Create(tex,new Rect(0,0,48,48),new Vector2(.5f,.5f),100,0,SpriteMeshType.FullRect,Vector4.one*21);
        shade=new Texture2D(256,2,TextureFormat.RGBA32,false){wrapMode=TextureWrapMode.Clamp};
        for(int x=0;x<256;x++){
            var fade=new Color(1,1,1,1-Mathf.SmoothStep(0,1,x/255f));
            shade.SetPixel(x,0,fade);shade.SetPixel(x,1,fade);
        }
        shade.Apply(false,true);
    }
    public Image Round(float x,float y,float w,float h,int c,float alpha=1,Transform parent=null,float radius=9){
        var img=Box(x,y,w,h,c,alpha,parent);
        img.sprite=corner;img.type=Image.Type.Sliced;
        img.pixelsPerUnitMultiplier=20f/Mathf.Min(radius,Mathf.Min(w,h)*.5f);
        return img;
    }
    public Image Panel(float x,float y,float w,float h,int tint=Ink,float opacity=.95f){
        var face=Round(x,y,w,h,tint,opacity,null,12);
        blockers.Add(face.rectTransform);
        return face;
    }
    public bool BlocksFloor(Vector2 pos){
        for(int i=0;i<blockers.Count;i++){
            var t=blockers[i];
            if(!t||!t.gameObject.activeInHierarchy)continue;
            Vector2 p=t.anchoredPosition;
            if(new Rect(p.x,-p.y,t.sizeDelta.x,t.sizeDelta.y).Contains(pos))return true;
        }
        foreach(var key in keys)if(key.area.Contains(pos))return true;
        return false;
    }
    public RawImage Icon(Glyph glyph,float x,float y,float size,int tone=White,Transform parent=null){
        var image=RectNode(parent?parent:root,glyph.ToString(),x,y,size,size).gameObject.AddComponent<RawImage>();
        image.texture=atlas;image.color=Tint(tone);image.material=overlay;image.raycastTarget=false;
        image.uvRect=new Rect((int)glyph%8/8f,.75f-((int)glyph/8)*.25f,.125f,.25f);return image;
    }
    public RectTransform Tile(float x,float y,float w,float h,Action cb,int tone=Ink,float alpha=1,bool flat=false){
        Image edge=null;
        if(!flat){
            Round(x,y+3,w,h,Night,.52f);
            edge=Round(x-1,y-1,w+2,h+2,White,.28f);
        }
        var surface=Round(x,y,w,h,tone,alpha);
        keys.Add(new Key{area=new Rect(x,y,w,h),surface=surface,color=tone,run=cb,edge=edge,alpha=alpha,flat=flat});
        return surface.rectTransform;
    }
    public RectTransform Link(float x,float y,float w,float h,Action run)=>Tile(x,y,w,h,run,Ink,0,true);
    public void GlyphKey(Glyph glyph,string name,float x,float y,Action run,int color=White){
        var k=Link(x,y,44,44,run);k.gameObject.name=name;Icon(glyph,9,9,26,color,k);
    }
    public void Tag(string label,float x,float y,float w,int tone,Transform parent=null){
        var t=Round(x,y,w,23,tone,.14f,parent,5).transform;
        Label(label,0,-1,w,24,13,tone,false,Mid,t);
    }
    void Fade(float x,float y,float w,float h,int tone,float opacity,bool reverse=false){
        var im=RectNode(root,"Lighting",x,y,w,h).gameObject.AddComponent<RawImage>();
        im.texture=shade;im.material=overlay;im.raycastTarget=false;
        im.color=Tint(tone,opacity);if(reverse)im.uvRect=new Rect(1,0,-1,1);
    }
    public void Cover(bool home){
        float ratio=player.vr?1:Mathf.Clamp(player.eye.aspect/(16f/9),.35f,3);
        float w=1280*Mathf.Max(1,ratio), h=720*Mathf.Max(1,1/ratio);
        float x=(1280-w)/2, y=(720-h)/2;
        Box(x,y,w,h,Night);
        Picture(Resources.Load<Texture2D>("cover"),-1,-1,1282,722);
        if(home){
            Fade(0,-1,846,722,Night,1);
            Fade(0,-1,639,722,Night,.78f);
            Fade(1030,-1,252,722,Night,.38f,true);
        }else Box(0,0,1280,720,Night,.842f);
        Box(0,0,1280,74,Night,.65f);
        Box(46,74,1188,1,White,.18f);
    }
}
