using UnityEngine;
using UnityEngine.InputSystem;
using UnityEngine.InputSystem.Controls;

// New Input System only. Desktop peripherals may be absent on a standalone headset.
internal static class LabInput {
    // Keep unattended input replays independent of a second real mouse moving over another window.
    internal static Mouse replayMouse;
    internal static Keyboard replayKeys;
    static Mouse Pointer=>replayMouse??Mouse.current;
    static Keyboard Keys=>replayKeys??Keyboard.current;
    static Key Map(KeyCode code){
        int n=(int)code;
        if(n>=(int)KeyCode.A&&n<=(int)KeyCode.Z)return Key.A+(n-(int)KeyCode.A);
        if(n>=(int)KeyCode.Alpha1&&n<=(int)KeyCode.Alpha9)return Key.Digit1+(n-(int)KeyCode.Alpha1);
        if(n>=(int)KeyCode.Keypad0&&n<=(int)KeyCode.Keypad9)return Key.Numpad0+(n-(int)KeyCode.Keypad0);
        switch(code){
          case KeyCode.Escape:return Key.Escape;case KeyCode.Space:return Key.Space;case KeyCode.Tab:return Key.Tab;
          case KeyCode.F1:return Key.F1;case KeyCode.F2:return Key.F2;
          case KeyCode.LeftShift:return Key.LeftShift;case KeyCode.Return:return Key.Enter;
          case KeyCode.KeypadPlus:return Key.NumpadPlus;case KeyCode.KeypadMinus:return Key.NumpadMinus;
          case KeyCode.Minus:return Key.Minus;case KeyCode.Equals:return Key.Equals;
          case KeyCode.LeftArrow:return Key.LeftArrow;case KeyCode.RightArrow:return Key.RightArrow;
          case KeyCode.UpArrow:return Key.UpArrow;case KeyCode.DownArrow:return Key.DownArrow;
          default:return Key.None;
        }
    }
    static KeyControl Control(KeyCode code){
        if(Keys==null)return null;
        Key k=Map(code);return k==Key.None?null:Keys[k];
    }
    public static bool GetKey(KeyCode code)=>Control(code)?.isPressed??false;
    public static bool GetKeyDown(KeyCode code)=>Control(code)?.wasPressedThisFrame??false;
    static ButtonControl Button(int n)=>n==0?Pointer?.leftButton:Pointer?.rightButton;
    public static bool GetMouseButton(int n)=>Button(n)?.isPressed??false;
    public static bool GetMouseButtonDown(int n)=>Button(n)?.wasPressedThisFrame??false;
    public static Vector3 mousePosition=>Pointer==null?new Vector3(-40,-40,0):(Vector3)Pointer.position.ReadValue();
    public static Vector2 mouseScrollDelta{
        get{
            if(Pointer==null)return Vector2.zero;
            var v=Pointer.scroll.ReadValue();return Mathf.Abs(v.y)>10?v/120f:v;
        }
    }
    public static float GetAxisRaw(string axis){
        if(Pointer==null)return 0;
        var change=Pointer.delta.ReadValue();
        return (axis=="Mouse X"?change.x:change.y)*.1f;
    }
}
