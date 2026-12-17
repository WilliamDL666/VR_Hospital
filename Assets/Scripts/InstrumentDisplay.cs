using System;
using UnityEngine;
using static PanelUI;
using static LabAssets;

// Reference models remain separate from unopened stock and scoring.
public sealed partial class NursingLab {
    static string ReferenceKey(int number) => "in"+number.ToString("00");
    static readonly string[] InstrumentNames = {
        "", "剪刀  470179", "马里兰双极钳  470172", "无创双极钳  470205",
        "大力抓钳  470093", "无创抓钳  470049", "黑钻微型钳  470033",
        "电钩", "持针器  470006", "穿刺器外鞘  × 4", "钝头闭孔器",
        "双极连接线", "单极连接线", "腹腔镜施夹钳（大）", "腹腔镜施夹钳（中）", "30° 镜"
    };
    void ArrangeSamples() {
        // Keep the spindle route clear. Four instruments in the urology set,
        // four assembled sleeves and a separate accessory tray.
        void Set(int id,float x,float y,float z) {
            Piece(ReferenceKey(id),V(x,y,z),id==15?.61f:id==13||id==14?.89f:1f).localRotation=Quaternion.Euler(90,0,0);
        }
        Block(V(2.11f,.966f,.787f),V(.689f,.012f,.38f),0x287e83);
        Block(V(2.876f,.966f,.787f),V(.75f,.012f,.38f),0x287e83);
        for(int i=0;i<4;i++){
            Set(new[]{5,1,3,2}[i],2.11f,.995f,.603f+.09f*i);
            Set(9,3.127f,.993f,.655f+.075f*i);
        }
        Set(11,2.64f,.99f,.79f);
        Set(12,2.89f,.99f,.79f);
        Set(13,2.018f,.9765f,.179f);
        Set(14,2.51f,.9765f,.179f);
        Set(10,2.544f,.975f,.299f);
        Set(15,2.98f,.986f,.217f);
    }
    bool OpenInstrumentTip(int id) {
        if(id<1||id>8)return false;
        ShowInstrument(id,true,false);
        return true;
    }
    void ShowInstrument(int id,bool close,bool study,bool test=false,int picked=0) {
        if(id<1 || id>=InstrumentNames.Length)return;
        OpenTriStudio(id,close?TriView.A:study&&!test?TriView.Trio:TriView.Full,study,test,picked);
    }
}
