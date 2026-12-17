using UnityEngine;
using static LabAssets;
using static PanelUI;

// Reuse a single collection in practice, assessment, the floor tour and editor bake.
public static class OperatingRoom {
    // Both room libraries use the same coordinates for this bay. Keep the
    // original triangles, vertex colours, UV ambient occlusion and normals.
    // Only these two draw lists change. No changes to the stockroom or FBX.
    static Mesh theatreView,storageView;
    static Material storageFinish;
    public static void RegisterStorage(string source,Mesh batch){
        bool shelf=source=="st9Room";
        if(!shelf&&source!="wards")return;
        if(shelf?storageView!=null:theatreView!=null)return;
        var points=batch.vertices;
        var triangles=batch.triangles;
        var visible=new int[points.Length];
        int count=0;
        for(int j=0;j<points.Length;j++){
            var p=points[j];
            bool inBay=p.x>=2.87f&&p.x<=4.77f&&p.z>=2.60f&&p.z<=3.65f&&p.y>=-.01f&&p.y<=2.352f;
            if(inBay==shelf)visible[j]=++count;
        }
        if(count==0||count==points.Length){
            Debug.LogWarning("Storage bay missing in "+source+"; retaining original room.");
            return;
        }
        int used=0;
        for(int j=0;j<triangles.Length;j+=3){
            int a=visible[triangles[j]],b=visible[triangles[j+1]],c=visible[triangles[j+2]];
            if((a==0)!=(b==0)||(a==0)!=(c==0)){
                Debug.LogWarning("Storage boundary intersects "+source+"; retaining original room.");
                return;
            }
            if(a==0)continue;
            triangles[used++]=a-1;triangles[used++]=b-1;triangles[used++]=c-1;
        }
        T[] SelectVisible<T>(T[] input){
            var output=new T[count];
            for(int j=0;j<visible.Length;j++)if(visible[j]!=0)output[visible[j]-1]=input[j];
            return output;
        }
        var view=new Mesh{name=shelf?"st9Room • theatre storage":"wards • storage bay cleared",
            indexFormat=count>65535?UnityEngine.Rendering.IndexFormat.UInt32:UnityEngine.Rendering.IndexFormat.UInt16};
        view.vertices=SelectVisible(points);
        view.normals=SelectVisible(batch.normals);
        view.uv=SelectVisible(batch.uv);
        var baked=batch.uv2;
        if(baked!=null&&baked.Length==points.Length)view.uv2=SelectVisible(baked);
        view.colors32=SelectVisible(batch.colors32);
        view.SetTriangles(triangles,0,used,0,true);
        if(Application.isPlaying)view.UploadMeshData(!Viewer.Arg("-export9"));
        if(shelf)storageView=view;
        else theatreView=view;
    }
    public static void Details(LabAssets src,Transform room){
        var surface=room.Find("wards surface");
        if(surface&&theatreView&&storageView){
            if(!storageFinish)storageFinish=new Material(Resources.Load<Shader>("StockMetal9"));
            var cabinet=Node("手术间 · 不锈钢器械柜与蓝色无菌包",room).gameObject;
            cabinet.AddComponent<MeshFilter>().sharedMesh=storageView;
            cabinet.AddComponent<MeshRenderer>().sharedMaterial=storageFinish;
            surface.GetComponent<MeshFilter>().sharedMesh=theatreView;
        }
        void At(string id,float x,float z,float yaw,float scale=1){
            var t=src.Piece(id,room,new Vector3(x,.001f,z),scale);t.localRotation=Quaternion.Euler(0,yaw,0);
        }
        At("orUltrasound",-3.89f,-4.76f,-144,.88f);
        At("orMobile",4.42f,-1.13f,79);
        At("orSupplyCart",-4.31f,-2.35f,-84);
        At("orTrayCart",3.35f,-5.47f,173);
        At("orStool",-2.96f,-.656f,114,.86f);
        At("orCabinet",-4.527f,-3.372f,-90);
    }
    public static bool Blocked(Vector3 p){
        bool Near(float x,float z,float w,float d)=>Mathf.Abs(p.x-x)<w&&Mathf.Abs(p.z-z)<d;
        return Near(-3.89f,-4.76f,.846f,.827f)||Near(4.42f,-1.13f,.49f,.672f)||
            Near(-4.31f,-2.35f,.47f,.664f)||Near(3.35f,-5.47f,.652f,.516f)||
            Near(-2.96f,-.656f,.434f,.424f)||Near(-4.527f,-3.372f,.418f,.523f);
    }
}

public sealed partial class NursingLab {
    // Each physical key stays on the same handle during selection and confirmation.
    Vector3 ScopePanel=>ArmPort(Retro?2:1)+V(0,-.002f,-.248f);
    Transform pressedOptic;
    void ScopeHandle(){
        var center=ScopePanel;
        bool lamp=Task.kind=="hold";
        objective=lamp?"在 30° 内窥镜上长按定位键，保持 0.7 秒":"在 30° 内窥镜手柄上打开照明";
        if(exam)objective=Task.prompt;
        var t=Node("内窥镜 · 按键与环箍",stations,center);
        void Band(float y1,float y2,float radius,int color){
            PortBand(t,V(0,y1,0),V(0,y2,0),radius,color);
        }
        assets.Piece("sc9Controller",t,default);
        Band(.14f,.201f,.021f,0xB7C1CA);
        PortBand(t,V(0,.182f,0),V(0,.182f,.204f),.017f,Alloy);
        Collar(t,V(0,-.058f,-.108f),.0113f,.008f,lamp?Mint:Ink);
        int wanted=Task.answer[0];
        for(int i=0;i<3;i++){
            int k=i;var origin=V((i-1)*.058f,.013f,-.118f);
            var key=Node("镜头键 "+Task.opts[i],t,origin);
            int ink=i==2&&lamp?Pine:MetalShade;
            Collar(key,default,.027f,.012f,MetalShade);
            Collar(key,V(0,0,-.004f),.0245f,.013f,i==2&&lamp?Mint:White);
            void Line(float ax,float ay,float bx,float by){
                PortBand(key,V(ax,ay,-.012f),V(bx,by,-.012f),.0015f,ink);
            }
            void Ring(float x,float y,float r){
                Collar(key,V(x,y,-.011f),r,.002f,ink);
                Collar(key,V(x,y,-.012f),r-.0025f,.002f,i==2&&lamp?Mint:White);
            }
            if(i==0){
                Ring(0,0,.0115f);
                for(int u=-1;u<2;u+=2){Line(0,u*.005f,0,u*.016f);Line(u*.005f,0,u*.016f,0);}
            }else if(i==1){
                Line(-.014f,.009f,.014f,.009f);Line(-.014f,-.01f,.014f,-.01f);
                for(int u=-1;u<2;u+=2)Line(u*.014f,.009f,u*.014f,-.01f);
                Ring(0,0,.0066f);
            }else{
                Ring(0,.002f,.009f);Line(-.005f,-.009f,.005f,-.009f);Line(-.003f,-.013f,.003f,-.013f);
                for(int j=0;j<5;j++){
                    float a=j*Mathf.PI/4f;
                    Line(Mathf.Cos(a)*.012f,Mathf.Sin(a)*.012f+.002f,Mathf.Cos(a)*.016f,Mathf.Sin(a)*.016f+.002f);
                }
            }
            string caption=exam?"镜头按键 "+(k+1):Task.opts[k];
            Add(caption,key.position,()=>{
                if(k!=wanted){Error("按键与本次镜头任务不符");return;}
                Sound(2);LogStep("内窥镜   "+Task.opts[k]);Finish();
            },k==wanted,.028f,2.02f,lamp&&k==wanted?.7f:0);
            if(k==wanted)pressedOptic=key;
        }
    }
}


