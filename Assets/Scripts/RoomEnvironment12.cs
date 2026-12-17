using UnityEngine;
using UnityEngine.Rendering;

// A static, prefiltered view of the surrounding fixtures for satin metal. Capture
// before the role, held items and task stations are installed. Never render per eye.
public sealed class RoomEnvironment12 : MonoBehaviour {
    const int Size = 128;
    static readonly int Map = Shader.PropertyToID("_WardEnv");
    static readonly int Probe = Shader.PropertyToID("_WardProbe");
    static readonly int FloorLive = Shader.PropertyToID("_Reflect9");
    readonly RenderTexture[] cubes = new RenderTexture[2];
    readonly bool[] failed = new bool[2];

    static readonly int Volume=Shader.PropertyToID("_ShelfLight12");
    static readonly int HasVolume=Shader.PropertyToID("_ShelfLightReady");
    Texture3D density;

    // stock9 combines fixed decorations in one display mesh. Translate whole
    // stacks (labels included) onto their boards without touching source FBXs,
    // pickable parcels or the independent gameplay inventory. Skip revised
    // layouts if the affected subset or its connectivity has changed.
    internal static void SeatShelfProps(Vector3[] points,int[] triangles) {
        if(points.Length!=137440)return;
        var offsets=new float[points.Length];
        int moved=0;
        for(int j=0;j<points.Length;j++){
            Vector3 p=points[j];
            float x=Mathf.Abs(Mathf.Abs(p.x)-3.82f);
            if(x>=.86f||p.z<=2.63f||p.z>=3.099f)continue;
            float gap=p.y>.948f&&p.y<1.286f ? .0085f:
                      p.y>1.365f&&p.y<1.703f ? .0105f:
                      p.y>1.795f&&p.y<2.133f ? .0115f:0;
            if(gap==0)continue;
            offsets[j]=gap+(x<.159f ? .043f:0);
            ++moved;
        }
        if(moved!=43212)return;
        for(int j=0;j<triangles.Length;j+=3){
            float h=offsets[triangles[j]];
            if(h!=offsets[triangles[j+1]]||h!=offsets[triangles[j+2]])return;
        }
        for(int j=0;j<points.Length;j++)points[j].y-=offsets[j];
        Debug.Log("SHELF CONTACT PASS "+moved);
    }

    void Awake() {
        Shader.SetGlobalFloat(HasVolume,0);
        if(!SystemInfo.supports3DTextures || SystemInfo.maxTexture3DSize<216 ||
           !SystemInfo.SupportsTextureFormat(TextureFormat.R8)) return;
        var bake=Resources.Load<TextAsset>("ShelfLight12");
        if(!bake)return;
        try {
            byte[] bytes=bake.bytes;
            if(bytes.Length!=192*160*216)return;
            density=new Texture3D(192,160,216,TextureFormat.R8,false) {
                name="Stockroom light field",filterMode=FilterMode.Bilinear,
                wrapMode=TextureWrapMode.Clamp,hideFlags=HideFlags.HideAndDontSave
            };
            density.SetPixelData(bytes,0);
            density.Apply(false,true);
            Shader.SetGlobalTexture(Volume,density);
            Shader.SetGlobalFloat(HasVolume,1);
            Debug.Log("SHELF LIGHT PASS 192x160x216");
        } catch(System.Exception e) {
            Debug.LogWarning("Using vertex occlusion. "+e.Message);
            if(density)Destroy(density);
        } finally { Resources.UnloadAsset(bake); }
    }

    public void Select(string area) {
        Shader.SetGlobalVector(Probe, Vector4.zero);
        int index = area=="stock" ? 0 : area=="wards" ? 1 : -1;
        if(index<0 || failed[index] || !SystemInfo.SupportsRenderTextureFormat(RenderTextureFormat.ARGB32)) return;
        Vector3 centre = index==0 ? new Vector3(.32f,1.45f,-.20f) : new Vector3(.65f,1.56f,-1.06f);
        if(!cubes[index] || !cubes[index].IsCreated()) {
            if(cubes[index]) Destroy(cubes[index]);
            cubes[index]=CaptureRoom(area,centre);
            failed[index]=!cubes[index];
        }
        if(!cubes[index]) return;
        Shader.SetGlobalTexture(Map,cubes[index]);
        Shader.SetGlobalVector(Probe,new Vector4(centre.x,centre.y,centre.z,1));
    }

    RenderTexture CaptureRoom(string area,Vector3 centre) {
        var obj=new GameObject("Static room reflection") {hideFlags=HideFlags.HideAndDontSave};
        var sampler=obj.AddComponent<Camera>();
        sampler.enabled=false;
        sampler.transform.position=centre;
        sampler.nearClipPlane=.12f;
        sampler.farClipPlane=18;
        sampler.stereoTargetEye=StereoTargetEyeMask.None;
        sampler.clearFlags=CameraClearFlags.SolidColor;
        sampler.backgroundColor=new Color(.45f,.51f,.55f);
        sampler.cullingMask=1;
        sampler.allowHDR=false;
        sampler.allowMSAA=false;
        sampler.useOcclusionCulling=false;
        var rt=new RenderTexture(Size,Size,16,RenderTextureFormat.ARGB32){
            name="Reflected room / "+area,dimension=TextureDimension.Cube,
            useMipMap=true,autoGenerateMips=false,filterMode=FilterMode.Trilinear,
            wrapMode=TextureWrapMode.Clamp,hideFlags=HideFlags.HideAndDontSave
        };
        var old=RenderTexture.active;
        float plane=Shader.GetGlobalFloat(FloorLive);
        bool captured=false;
        try {
            Shader.SetGlobalFloat(FloorLive,0);
            if(!rt.Create() || !sampler.RenderToCubemap(rt,63)) return null;
            rt.GenerateMips();
            captured=true;
            Debug.Log("ROOM REFLECTION PASS "+area+" "+Size);
            return rt;
        } catch(System.Exception e) {
            Debug.LogWarning("Room reflection unavailable. Using soft lights. "+e.Message);
            return null;
        } finally {
            RenderTexture.active=old;
            Shader.SetGlobalFloat(FloorLive,plane);
            Destroy(obj);
            if(!captured) { rt.Release(); Destroy(rt); }
        }
    }
    void OnDestroy() {
        if(density) {
            if(Shader.GetGlobalTexture(Volume)==density) {
                Shader.SetGlobalFloat(HasVolume,0);
                Shader.SetGlobalTexture(Volume,(Texture)null);
            }
            Destroy(density);
        }
        foreach(var cube in cubes) if(cube) {
            if(Shader.GetGlobalTexture(Map)==cube) {
                Shader.SetGlobalVector(Probe,Vector4.zero);
                Shader.SetGlobalTexture(Map,(Texture)null);
            }
            cube.Release(); Destroy(cube);
        }
    }
}
