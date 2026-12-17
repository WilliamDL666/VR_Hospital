using System.IO;
using System.Collections;
using UnityEngine;
using static PanelUI;

public sealed partial class NursingLab {
    RoomEnvironment12 lightProbe;
    void RoomLight9(string key) {
        if(!player.vr){player.eye.fieldOfView=key=="stock"?54:61;ui.Frame();}
        Shader.SetGlobalFloat("_StudioOR",key=="wards"?1:key=="stock"?2:0);
        if(!lightProbe)lightProbe=player.eye.gameObject.AddComponent<RoomEnvironment12>();
        lightProbe.Select(key);
    }
    // Capture the same render path as the desktop player. No reference art is loaded here.
    IEnumerator Plates9(){
        dry=true; photoMode=true; exam=false;
        Directory.CreateDirectory(CaptureDir);
        yield return null;
        Home();Begin("S","S01");
        for(int i=0;i<25;i++)yield return null;
        yield return Capture("01-stock");ExportStudy9("stock");
        ui.Clear();
        player.Place(V(.54f,0,-2.64f),V(-.5f,1.42f,-1.17f));player.eye.fieldOfView=27;
        yield return null;yield return Capture("staff");
        player.eye.fieldOfView=65;
        Home();Begin("C","C03"); ui.Clear();
        player.Place(V(.32f,0,-4.84f),V(.195f,1.42f,-.27f));player.eye.fieldOfView=54;
        for(int i=0;i<8;i++)yield return null;
        yield return Capture("02-room");ExportStudy9("room");
        player.eye.fieldOfView=65;
        Home();Begin("S","S03");ui.Clear();
        player.Place(V(3.73f,0,.11f),V(3.705f,1.62f,1.02f));
        player.rig.position+=Vector3.down*.327f;player.eye.fieldOfView=36;
        yield return null;yield return Capture("04-tower");
        player.eye.fieldOfView=65;
        Home();Begin("S","S02");yield return null;yield return Capture("identify9");
        ShowScopeTable();yield return null;yield return Capture("03-scopes"); ExitDetail();
        Home();Begin("C","C03");yield return null;yield return Capture("board9");
        Home();Begin("S","S04");yield return null;yield return Capture("assembly9");
        Home();Begin("S");yield return null;yield return Capture("gate9");
        Debug.Log("PLATES 9 PASS");
        Application.Quit();
    }
}
