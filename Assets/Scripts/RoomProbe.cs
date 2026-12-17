using UnityEngine;
using UnityEngine.Rendering;
// One reflection cube for the room the player is in. Rendered from the real scene a few
// frames after the room changes, then read by the surface shaders with box projection.
// No Unity ReflectionProbe, lights or baked assets are involved.
public sealed class RoomProbe : MonoBehaviour {
    public Camera eye;
    Camera lens;
    RenderTexture cube;
    Bounds box;
    bool boxed,dirty;
    int due;
    float last=-10;
    Vector3 lastSpot;
    public int captures;
    static readonly int on=Shader.PropertyToID("_Probe9On"),capture=Shader.PropertyToID("_Probe9Capture");
    void Awake(){
        if(!SystemInfo.SupportsRenderTextureFormat(RenderTextureFormat.ARGBHalf)&&!SystemInfo.SupportsRenderTextureFormat(RenderTextureFormat.ARGB32)){enabled=false;return;}
        var format=SystemInfo.SupportsRenderTextureFormat(RenderTextureFormat.ARGBHalf)?RenderTextureFormat.ARGBHalf:RenderTextureFormat.ARGB32;
        cube=new RenderTexture(256,256,16,format){
            name="Room reflection",dimension=TextureDimension.Cube,useMipMap=true,autoGenerateMips=false,
            filterMode=FilterMode.Trilinear,wrapMode=TextureWrapMode.Clamp,antiAliasing=1};
        cube.Create();
        var o=new GameObject("房间反射采集");o.hideFlags=HideFlags.HideAndDontSave;
        lens=o.AddComponent<Camera>();lens.enabled=false;
        lens.clearFlags=CameraClearFlags.SolidColor;lens.backgroundColor=new Color(.78f,.8f,.82f,1);
        lens.nearClipPlane=.12f;lens.farClipPlane=60;lens.allowMSAA=false;lens.allowHDR=true;
        lens.useOcclusionCulling=false;lens.depthTextureMode=DepthTextureMode.None;
        // Interface, pendant and inspection layers are not part of the room.
        lens.cullingMask=~((1<<28)|(1<<25)|(1<<5));
        Shader.SetGlobalFloat(on,0);Shader.SetGlobalFloat(capture,0);
    }
    // A closed room: reflections are projected onto its walls.
    // Rendered in this frame's LateUpdate, once the caller has finished furnishing the room.
    public void Frame(Bounds room){box=room;boxed=true;dirty=true;due=Time.frameCount;last=-10;}
    // Open floor plan: follow the player, no projection.
    public void Roam(){boxed=false;Refresh();}
    public void Refresh(){dirty=true;due=Time.frameCount+2;}
    void LateUpdate(){
        if(!cube||!lens)return;
        if(!boxed&&eye&&(eye.transform.position-lastSpot).sqrMagnitude>2.2f&&Time.unscaledTime-last>.8f)Refresh();
        if(!dirty||Time.frameCount<due||Time.unscaledTime-last<.35f)return;
        Render();
    }
    void Render(){
        dirty=false;last=Time.unscaledTime;
        Vector3 spot;
        if(boxed){
            spot=box.center;spot.y=box.min.y+Mathf.Min(1.9f,box.size.y*.6f);
        }else{
            spot=eye?eye.transform.position:transform.position;
            if(spot.y<1.2f)spot.y=1.5f;
        }
        lastSpot=eye?eye.transform.position:spot;
        lens.transform.SetPositionAndRotation(spot,Quaternion.identity);
        Shader.SetGlobalFloat(capture,1);
        bool done;
        try{done=lens.RenderToCubemap(cube,63);}
        finally{Shader.SetGlobalFloat(capture,0);}
        if(!done){Shader.SetGlobalFloat(on,0);return;}
        cube.GenerateMips();
        captures++;
        Shader.SetGlobalTexture("_Probe9",cube);
        Shader.SetGlobalVector("_Probe9Pos",new Vector4(spot.x,spot.y,spot.z,boxed?1:0));
        Shader.SetGlobalVector("_Probe9Min",boxed?box.min:spot-Vector3.one*40);
        Shader.SetGlobalVector("_Probe9Max",boxed?box.max:spot+Vector3.one*40);
        Shader.SetGlobalFloat(on,1);
    }
    void OnDisable(){Shader.SetGlobalFloat(on,0);}
    void OnDestroy(){
        Shader.SetGlobalFloat(on,0);
        if(lens)Destroy(lens.gameObject);
        if(cube){cube.Release();Destroy(cube);}
    }
}
