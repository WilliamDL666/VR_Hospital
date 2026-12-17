using System;
using System.IO;
using System.Collections;
using UnityEngine;
#if !UNITY_ANDROID
using UnityEngine.InputSystem;
using UnityEngine.InputSystem.LowLevel;
#endif

public sealed partial class NursingLab {
    IEnumerator CheckWalking(){
#if !UNITY_ANDROID
        dry=true;
        Directory.CreateDirectory(CaptureDir);
        var mode=InputSystem.settings.backgroundBehavior;
        InputSystem.settings.backgroundBehavior=InputSettings.BackgroundBehavior.IgnoreFocus;
        var kb=InputSystem.AddDevice<Keyboard>();
        var mouse=InputSystem.AddDevice<Mouse>();
        LabInput.replayMouse=mouse;LabInput.replayKeys=kb;
        bool success=false;
        int samples=0;
        var center=new Vector2(Screen.width*.5f,Screen.height*.5f);
        void Check(bool ok,string test){
            if(!ok)throw new InvalidOperationException("WALK FAIL "+test+" page="+page+" pos="+player.position+
                " mouse="+ui.pointer+" goal="+walkFocus?.name+" left="+walkRemaining);
        }
        Ray Aim(Vector3 at)=>new Ray(player.position,(at-player.position).normalized);
        void Click(bool down)=>InputSystem.QueueStateEvent(mouse,new MouseState{position=center,buttons=(ushort)(down?1:0)});
        void Simulate(Vector3 destination){
            int ticks=0;
            while(FloorWalking&&ticks++<1400){
                AdvanceWalk(.032f);
                Check(CanStand(player.position),"obstacle or boundary");
                samples++;
            }
            Check(!FloorWalking&&Dist(player.position,destination)<.018f,"arrival "+destination);
        }
        try{
            StartTour();
            var gate=V(11.4f,0,4.23f);
            Check(!PlotWalk(Aim(V(19,0,4.51f))),"tour wall");
            Check(!PlotWalk(Aim(V(11.3f,0,6.25f))),"bench bypass");
            player.Place(Flat(player.position),gate);yield return null;
            Click(true);yield return null;yield return new WaitForEndOfFrame();
            Check(FloorWalking&&walkMark.Visible,"tour mouse");
            Click(false);yield return null;yield return Capture("walk-target");
            var prior=player.position;
            for(int i=0;i<7;i++)yield return null;
            Check(Dist(player.position,prior)>.005f,"walk starts");
            InputSystem.QueueStateEvent(kb,new KeyboardState(Key.A));yield return null;yield return new WaitForEndOfFrame();
            Check(!FloorWalking&&!walkMark.Visible,"keyboard interrupted route");
            InputSystem.QueueStateEvent(kb,new KeyboardState());yield return null;
            TourJump(3);
            var aisle=V(18.47f,0,18.34f);
            player.Place(V(18.47f,0,14.18f),aisle);
            Check(PlotWalk(Aim(aisle))&&path.Count>2,"cart detour");
            Simulate(aisle);
            Check(PlotWalk(Aim(V(18.47f,0,15.62f))),"return aisle");
            TourJump(6);Check(!FloorWalking,"overview stops");
            Click(true);yield return null;yield return new WaitForEndOfFrame();
            Check(!FloorWalking&&overview,"overview click");
            Click(false);yield return null;LeaveTour();yield return null;
            exam=true;Begin("S");
            Check(!PlotWalk(Aim(V(0,0,-1.5f))),"closed gate");
            var gateSpot=targets[1];
            player.Place(Flat(player.position),gateSpot.pos);yield return null;
            Click(true);yield return null;yield return new WaitForEndOfFrame();
            Check(FloorWalking&&walkFocus==gateSpot,"far interaction");
            int guard=0;
            while(FloorWalking&&guard++<300)yield return null;
            yield return null;yield return Capture("walk-item");
            Check(!FloorWalking&&CanOperate(gateSpot)&&prep==0&&!IsMoving,"arrival did not activate held click");
            Click(false);yield return null;yield return new WaitForEndOfFrame();
            Click(true);yield return null;yield return new WaitForEndOfFrame();
            Check(IsMoving&&!FloorWalking,"second click starts interaction");
            Click(false);guard=0;
            while(IsMoving&&guard++<240)yield return null;
            Check(prep==1,"gate action");
            player.Place(V(-2.62f,0,-3.74f),Best.pos);
            Check(!CanOperate(Best),"slippers invisible through gate wall");
            Check(!PlotWalk(Aim(V(0,0,.84f))),"skipping clothing step");
            Home();exam=false;Begin("S","S01");yield return null;
            var target=V(-.335f,0,1.14f);
            player.Place(V(-.335f,0,-3.4f),target);yield return null;
            Click(true);yield return null;yield return new WaitForEndOfFrame();
            Check(FloorWalking&&path.Count>2,"stock room ground click");
            Click(false);yield return null;yield return Capture("walk-route");
            Simulate(target);
            Check(cartCount==0&&ledger.InHand==0,"travel preserved stock");
            bool handled=false;
            player.Place(Flat(player.position),V(-1.2f,0,-2.9f));
            ui.Button("测试",571,319,138,82,()=>handled=true);
            yield return null;Click(true);yield return null;yield return new WaitForEndOfFrame();
            Check(handled&&!FloorWalking,"button consumed input");
            Click(false);yield return null;
            Home();Begin("C","C01");yield return null;
            target=V(-2.8f,0,-4.42f);
            player.Place(V(1.38f,0,.44f),target);
            Check(PlotWalk(Aim(target))&&path.Count>2,"operating room detour");
            Simulate(target);
            Check(PlotWalk(Aim(V(1.1f,0,-4.1f))),"operating room redirect");
            Rebuild();Check(!FloorWalking&&!walkMark.Visible,"step reset");
            success=true;
            Debug.Log("WALK PASS desktop clicks, tour, work, exam, detours, walls, preparation gates, keyboard cancel, UI, interaction, inventory, checks="+samples);
        }finally{
            LabInput.replayMouse=null;LabInput.replayKeys=null;
            InputSystem.RemoveDevice(kb);InputSystem.RemoveDevice(mouse);
            InputSystem.settings.backgroundBehavior=mode;
            Application.Quit(success?0:1);
        }
#else
        yield break;
#endif
    }
}
