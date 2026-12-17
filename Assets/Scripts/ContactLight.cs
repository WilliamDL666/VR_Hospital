using UnityEngine;
public sealed class ContactLight:MonoBehaviour {
    Material surface;Camera view;
    void Awake(){
        view=GetComponent<Camera>();
        var shader=Resources.Load<Shader>("Contact");
        if(!shader||!shader.isSupported||!SystemInfo.SupportsRenderTextureFormat(RenderTextureFormat.RGHalf)){
            enabled=false;return;
        }
        surface=new Material(shader);
    }
    void OnEnable(){view.depthTextureMode|=DepthTextureMode.Depth;}
    void OnDisable(){if(view)view.depthTextureMode&=~DepthTextureMode.Depth;}
    void OnDestroy(){if(surface)Destroy(surface);}
    [ImageEffectOpaque]
    void OnRenderImage(RenderTexture src,RenderTexture dst){
        if(!surface){Graphics.Blit(src,dst);return;}
        int w=src.width/2,h=src.height/2;
        var shade=RenderTexture.GetTemporary(w,h,0,RenderTextureFormat.RGHalf);
        shade.filterMode=FilterMode.Bilinear;
        surface.SetVector("_ShadeParams",new Vector4(w,h,1f/w,1f/h));
        Graphics.Blit(src,shade,surface,0);
        surface.SetTexture("_Shade",shade);
        Graphics.Blit(src,dst,surface,1);
        RenderTexture.ReleaseTemporary(shade);
    }
}
