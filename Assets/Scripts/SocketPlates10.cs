using System;
using System.IO;
using System.Collections;
using UnityEngine;

public sealed partial class NursingLab {
    IEnumerator SocketPlates10(){
        dry=true;photoMode=true;exam=false;
        Directory.CreateDirectory(CaptureDir);
        yield return null;
        Home();Begin("C","C03");
        yield return null;
        player.Place(WireStand,WireFocus); Rebuild();yield return null;
        yield return Capture("wire10");
        ui.Clear();
        IEnumerator Front(float x,float z,float fov,string key){
            player.Place(V(x,0,z),V(EnergyFace.x,1.62f,EnergyFace.z));
            player.rig.position+=Vector3.down*.208f;
            player.eye.fieldOfView=fov;
            yield return null;
            yield return Capture(key);
        }
        yield return Front(3.705f,.407f,28.8f,"ports10");
        yield return Front(3.431f,.584f,39.4f,"sockets10");
        player.eye.fieldOfView=61;
        int previous=0;
        for(int i=0;i<5;i++){
            player.Place(WireStand,WireFocus);
            if(FeedReady||Best.pos!=RestPoint(i))throw new Exception("Source "+i);
            Best.use();yield return null;
            if(Best.pos!=JackPoint(i))throw new Exception("Target "+i);
            Best.use();
            player.Place(WireStand,WireFocus);
            yield return null;
            if(tower.mask!=(previous|1<<i)||FeedReady!=(i==4))throw new Exception("Mask "+i);
            previous=tower.mask;
            yield return Capture("wire10-"+(i+1));
        }
        Debug.Log("SOCKET PASS five attachments and monitor");
        Application.Quit(0);
    }
}
