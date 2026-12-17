using System.Collections;
using System.IO;
using UnityEngine;
// A repeatable in-engine camera run for inspecting continuous animation.
public sealed partial class NursingLab {
    int frameNo;bool recording;
    Texture2D frame;
    RenderTexture movie;
    string frameFolder;
    IEnumerator Frames(int count){
        var end=new WaitForEndOfFrame();
        for(int i=0;i<count;i++){
            yield return end;
            var old=RenderTexture.active;
            Canvas.ForceUpdateCanvases();
            player.eye.Render();RenderTexture.active=movie;
            frame.ReadPixels(new Rect(0,0,Screen.width,Screen.height),0,0,false);
            frame.Apply(false,false);RenderTexture.active=old;
            File.WriteAllBytes(Path.Combine(frameFolder,(frameNo++).ToString("0000")+".jpg"),frame.EncodeToJPG(95));
            yield return null;
        }
    }
    IEnumerator DemoAction(int rest=10){
        var t=Best;
        if(!CanOperate(t)||travel||IsMoving){
            Debug.LogError("LAB STAGE OUTSIDE "+frameNo+" "+t?.name+" "+player.position+" "+t?.pos);
            Application.Quit(4);yield break;
        }
        Debug.Log("LAB RECORD "+frameNo+"  "+t.name+" distance="+Dist(player.position,t.pos));
        if(dwellSeconds.TryGetValue(t,out float duration)){
            int frames=Mathf.Max(1,Mathf.CeilToInt(duration*30));
            for(int n=0;n<frames;n++){
                progress.rectTransform.sizeDelta=new Vector2(514f*(n+1)/frames,5);yield return Frames(1);
            }
        }
        StartAction(t);
        while(IsMoving)yield return Frames(1);
        yield return Frames(rest);
    }
    IEnumerator WalkTo(bool turn=false){
        Approach(turn,true);
        while(travel)yield return Frames(1);
        yield return Frames(6);
    }
    // Short preview uses the regular route planner and interaction animations.
    IEnumerator WalkShot(Vector3 goal,Spot spot=null){
        if(!PlotWalk(new Ray(player.position,(goal-player.position).normalized),spot)){
            Debug.LogError("LAB SHOT BLOCKED "+goal);Application.Quit(5);yield break;
        }
        while(FloorWalking)yield return Frames(1);
        yield return Frames(15);
    }
    IEnumerator DesktopPreview(){
        preferred="S";exam=false;Home();yield return Frames(54);
        StartTour();
        Vector3 goal=V(11.38f,0,4.23f);
        player.Place(Flat(player.position),goal);
        yield return Frames(18);yield return WalkShot(goal);
        TourJump(4);yield return Frames(55);LeaveTour();
        Begin("S");yield return Frames(26);
        yield return WalkShot(targets[1].pos,targets[1]);
        StartAction(targets[1]);while(IsMoving)yield return Frames(1);
        yield return Frames(14);
        Begin("S","S01");PickRow(13);ChangeBatch(4);Approach();
        yield return Frames(39);yield return DemoAction(15);
        InspectStock();yield return Frames(10);
        for(int n=0;n<39;n++){
            inspection.localRotation=Quaternion.Euler(10,-18+46f*Mathf.SmoothStep(0,1,n/38f),-4);
            yield return Frames(1);
        }
        ExitDetail();yield return WalkTo();yield return DemoAction(24);
        yield return WalkTo(true);yield return DemoAction(38);
        Debug.Log("LAB SHOT COMPLETE cart="+cartCount);
    }
    IEnumerator ShowGameplay(){
        Application.logMessageReceived+=(m,stack,type)=>{if(type==LogType.Exception)Application.Quit(6);};
        dry=true;recording=true;Time.captureDeltaTime=1f/30;
        frameFolder=Path.Combine(Path.GetDirectoryName(Application.dataPath),"Footage");
        Directory.CreateDirectory(frameFolder);
        frame=new Texture2D(Screen.width,Screen.height,TextureFormat.RGB24,false);
        movie=new RenderTexture(Screen.width,Screen.height,24,RenderTextureFormat.ARGB32);
        movie.antiAliasing=2;movie.Create();player.eye.targetTexture=movie;
        if(Viewer.Arg("-newgear")){yield return GearPreview();}
        else if(Viewer.Arg("-deskdemo")){yield return DesktopPreview();}
        else{
        Begin("S","S01");PickRow(13);ChangeBatch(3);Approach();
        yield return Frames(40);yield return DemoAction(20);
        InspectStock();yield return Frames(10);
        for(int n=0;n<48;n++){
            inspection.localRotation=Quaternion.Euler(-17,-16+215f*Mathf.SmoothStep(0,1,n/47f),-4);
            yield return Frames(1);
        }
        ExitDetail();yield return WalkTo();yield return DemoAction(16);
        yield return WalkTo(true);yield return DemoAction(25);
        PickRow(13);PickMode(Service.Return);ChangeBatch(1);yield return Frames(24);
        yield return WalkTo();yield return DemoAction(14);yield return WalkTo();yield return DemoAction(31);
        PickRow(13);ChangeBatch(2);yield return Frames(22);yield return DemoAction(14);
        yield return WalkTo();yield return DemoAction(12);yield return WalkTo(true);yield return DemoAction(20);
        PickMode(Service.Check);yield return Frames(49);
        Begin("S","S02");yield return Frames(18);yield return DemoAction(20);
        InspectTip(int.Parse(Task.model.Substring(1)));
        for(int k=0;k<57;k++){inspection.localRotation=Quaternion.Euler(65+85*Mathf.SmoothStep(0,1,k/56f),0,0);yield return Frames(1);}
        ExitDetail();Begin("S","S04");index=1;Rebuild();Approach();yield return Frames(18);
        for(int n=0;n<3;n++){yield return WalkTo(true);yield return DemoAction(14);}
        Begin("C","C03");yield return Frames(16);
        for(int n=0;n<5;n++){yield return WalkTo();yield return DemoAction(13);}
        }
        player.eye.targetTexture=null;movie.Release();recording=false;
        Debug.Log("LAB CLIP frames="+frameNo);
        Time.captureDeltaTime=0;Application.Quit();
    }
}
