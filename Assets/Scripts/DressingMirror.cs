using UnityEngine;
using static LabAssets;

// Off-axis reflection for the changing stall. Only the room and the dressed
// body are visible to the auxiliary camera. UI, hands and the mirror are excluded.
public sealed class DressingMirror : MonoBehaviour {
    Camera source,view;
    RenderTexture rt;
    Transform avatar;
    Material surface;
    const int Walls=26,Body=27;
    const float Edge=3.276f, Width=1.265f, Height=2.103f, Mid=1.195f;
    Vector3 last=Vector3.up*100;
    float yaw,stamp;
    public void Setup(Camera eyes, Transform body, Transform shell,Transform doors,Transform lockers,LabAssets lab){
        source=eyes;
        void Layer(Transform root,int index){foreach(var renderer in root.GetComponentsInChildren<MeshRenderer>())renderer.gameObject.layer=index;}
        Layer(shell,Walls); Layer(doors,Walls); Layer(lockers,Walls); Layer(body,Body);
        source.cullingMask&=~(1<<Body);
        avatar=Node("穿戴镜像",transform);
        body.SetParent(avatar,false);body.localPosition=new Vector3(.28f,0,-3.131f);
        view=Node("镜后相机",transform).gameObject.AddComponent<Camera>();
        view.enabled=false;
        view.cullingMask=(1<<Walls)|(1<<Body);
        view.stereoTargetEye=StereoTargetEyeMask.None;
        view.transform.rotation=Quaternion.Euler(0,180,0);
        view.clearFlags=CameraClearFlags.SolidColor;
        view.backgroundColor=Tint(0xc3dbe0);
        rt=new RenderTexture(416,704,24,RenderTextureFormat.ARGB32);
        rt.Create();view.targetTexture=rt;
        surface=new Material(Resources.Load<Shader>("Mirror"));
        surface.mainTexture=rt;
        var face=lab.Shape(transform,new Vector3(-.28f,Mid,Edge),new Vector3(Width,Height,1),0xffffff,PrimitiveType.Quad);
        face.GetComponent<MeshRenderer>().sharedMaterial=surface;
    }
    void LateUpdate(){
        if(!source||!avatar||!view)return;
        Vector3 p=source.transform.position;
        float a=source.transform.eulerAngles.y;
        if(Time.unscaledTime<stamp||p.z>Edge-.12f||source.transform.forward.z<.02f)return;
        if((p-last).sqrMagnitude<.000064f&&Mathf.Abs(Mathf.DeltaAngle(a,yaw))<.65f)return;
        stamp=Time.unscaledTime+.033f;last=p;yaw=a;
        avatar.position=new Vector3(p.x,0,p.z);avatar.rotation=Quaternion.Euler(0,a+180,0);
        view.transform.position=new Vector3(p.x,p.y,Edge*2-p.z);
        float d=Edge-p.z+.015f;
        view.nearClipPlane=d;view.farClipPlane=22;
        view.projectionMatrix=Matrix4x4.Frustum(p.x+.28f-Width*.5f,p.x+.28f+Width*.5f,Mid-Height*.5f-p.y,Mid+Height*.5f-p.y,d,22);
        view.Render();
    }
    void OnDestroy(){
        if(view)view.targetTexture=null;
        if(rt){rt.Release();Destroy(rt);}
        if(surface)Destroy(surface);
    }
}
