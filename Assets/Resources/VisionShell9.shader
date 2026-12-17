Shader "Nursing/Equipment face"
{
 Properties
 {
   _Type("0 panel, 1 gas unit, 2 lead, 3 display, 4 flat display, 5 rack",Float)=0
   _Tint("Display color",Color)=(1,1,1,1)
 }
 SubShader
 {
  Tags { "RenderType"="Opaque" "Queue"="Geometry" "DisableBatching"="True" }
  Pass
  {
   CGPROGRAM
   #pragma target 3.0
   #pragma multi_compile_instancing
   #pragma vertex vert
   #pragma fragment frag
   #include "UnityCG.cginc"
   float4 _Tint;
   float _Type;
   struct V {float4 vertex:POSITION; float3 normal:NORMAL; float4 color:COLOR; UNITY_VERTEX_INPUT_INSTANCE_ID};
   struct F {
       float4 position:SV_POSITION; float4 color:COLOR; float3 n:TEXCOORD0;
       float3 world:TEXCOORD1; float3 local:TEXCOORD2; UNITY_VERTEX_OUTPUT_STEREO
   };
   F vert(V v){
       F f;
       UNITY_SETUP_INSTANCE_ID(v);
       UNITY_INITIALIZE_OUTPUT(F,f);
       UNITY_INITIALIZE_VERTEX_OUTPUT_STEREO(f);
       f.position=UnityObjectToClipPos(v.vertex);
       f.world=mul(unity_ObjectToWorld,v.vertex).xyz;
       f.n=UnityObjectToWorldNormal(v.normal);
       f.local=v.vertex.xyz;f.color=v.color;
       return f;
   }
   float boxEdge(float2 p,float2 mm,float radius) {
       float2 q=abs(p)-mm+radius;
       return length(max(q,0))+min(max(q.x,q.y),0)-radius;
   }
   float edgeShadow(float2 p,float2 mm,float r,float softness){
       return 1-smoothstep(-1,softness,boxEdge(p,mm,r));
   }
   float glint(float3 v,float3 n,float3 l,float gloss){
       float3 h=l+v;
       float d=saturate(dot(h,n)*rsqrt(max(dot(h,h),1e-6)));
       return pow(d,14+142*gloss*gloss)*(.052+.14*gloss);
   }
   float3 ceiling(float3 r,float blur){
       float strip=1-smoothstep(.024,.175+blur,abs(r.y-.52+.075*r.x));
       float rail=1-smoothstep(.018,.14+blur,abs(r.y+.55-.07*r.x));
       float edge=1-smoothstep(.06,.25+blur,abs(r.x+.67));
       return (.269*strip+.146*rail+.131*edge)*float3(.959,.985,1);
   }
   fixed4 frag(F i):SV_Target {
       UNITY_SETUP_STEREO_EYE_INDEX_POST_VERTEX(i);
       float3 n=normalize(i.n);
       float3 v=normalize(_WorldSpaceCameraPos.xyz-i.world);
       float3 r=reflect(-v,n);
       float3 p=i.local*1000;
       if(_Type>=3 && _Type<5){
           if(_Type<4){
               // Soft keys are pieces of the panel display rather than raised cubes.
               float h=boxEdge(i.local.xy,float2(.5,.5),.21);
               clip(-h);
           }
           float top=.5+.5*i.local.y;
           float streak=1-smoothstep(.014,.13,abs(r.x*.94+r.y*.45+.122));
           float3 shade=_Tint.rgb*(.91+.099*top)+float3(.027,.032,.039)+streak*.027;
           return float4(saturate(shade),1);
       }
       float3 c=i.color.rgb;
       // Vertex alpha marks unlit printed legends and indicators in vision9.
       if(i.color.a>.85)return float4(c,1);
       float peak=max(max(c.r,c.g),c.b);
       float chroma=peak-min(min(c.r,c.g),c.b);
       float neutral=1-smoothstep(.115,.215,chroma);
       // The equipment library carries the finish palette in RGB. Neutral
       // intermediate tones are anodised rims, pale shells are moulded resin.
       float rimMetal=neutral*smoothstep(.39,.56,peak)*(1-smoothstep(.784,.866,peak));
       float brass=smoothstep(.15,.32,c.r-c.b)*smoothstep(.38,.58,c.g);
       float metal=max(rimMetal,brass);
       float dark=1-smoothstep(.14,.37,peak);
       float boot=_Type==2?(1-brass)*max(1-neutral,1-smoothstep(.23,.49,peak)):0;
       float3 dn=fwidth(n);
       float variance=saturate(dot(dn,dn)*1.9);
       float gloss=saturate(.55+.21*metal-.20*dark-.27*boot-.32*variance);
       float3 env=ceiling(r,(1-gloss)*.16+.15*variance)*(1-.45*variance);
       float fres=pow(saturate(1-dot(n,v)),4);
       float3 key=normalize(float3(-.52,.68,-.81));
       float3 fill=normalize(float3(.78,.53,-.39));
       float3 diffuse=float3(.635,.649,.668)+n.y*.134+float3(.315,.309,.299)*saturate(dot(n,key))+.118*saturate(dot(n,fill));
       float3 lit=c*diffuse;
       float3 satin=c*(.482+.32*diffuse+.19*r.y)+(.087+.59*env)*lerp(float3(1,1,1),c,brass);
       lit=lerp(lit,satin,metal);
       float spec=glint(v,n,key,gloss)+glint(v,n,fill,gloss)*.62;
       lit+=(spec*(1-.56*variance)+fres*float3(.084,.099,.115))*(1-.48*dark)*(1-.54*boot);
       lit+=env*(.094+.047*dark)*(1-metal)*(1-.39*boot);
       lit+=float3(.009,.011,.014)*dark;
       float shadow=1;
       if(_Type<1.5){
           float slope=1-smoothstep(.03,.37,abs(r.x+r.y*.23+.25));
           lit+=dark*(.01+.024*slope+.025*saturate(p.y/240+.45));
           // Shadows projected by the raised port rims and display gasket.
           float2 q=p.xy+float2(-1.7,4.1);
           if(_Type<.5){
               if(p.z> -9.5){
                   float left=edgeShadow(q-float2(-227,55),float2(52,25.5),24,8)
                             +edgeShadow(q-float2(-227,-30),float2(54.5,34),31,8);
                   float right=edgeShadow(q-float2(214,56),float2(59,25.5),16,8)
                             +edgeShadow(q-float2(218,-47),float2(63.5,23),13,8);
                   float lcd=edgeShadow(q-float2(-13,19),float2(136,82),9,8);
                   shadow*=1-saturate(left+right+lcd)*.44;
               }
               if(p.z> -4)shadow*=1-.31*edgeShadow(q-float2(253,-111),float2(27,23),5,7);
           }else if(p.z> -9.5){
               shadow*=1-.41*edgeShadow(q-float2(175,-65),float2(53,49),8,9);
               shadow*=1-.44*edgeShadow(q-float2(-19,1),float2(142.5,87.5),4,7);
           }
           shadow*=1-.32*smoothstep(3,158,p.z);
           shadow*=1-.115*smoothstep(.72,1,abs(p.y)/(_Type<.5?156:121));
           lit+=float3(.028,.029,.031)*saturate(abs(n.y));
       }
       // Retain the lead identification colour through the matte boot.
       if(_Type==2)lit+=boot*c*(.045+.082*saturate(n.y))+.063*env*(1-boot);
       lit*=shadow;
       if(_Type<.5 && p.z<20){
           // All recesses are open meshes. Attenuation follows the actual wall depth.
           float d=min(min(boxEdge(p.xy-float2(-227,55),float2(52,25.5),24),
                       boxEdge(p.xy-float2(-227,-30),float2(54.5,34),31)),
                       min(boxEdge(p.xy-float2(214,56),float2(59,25.5),16),
                       boxEdge(p.xy-float2(218,-47),float2(63.5,23),13)));
           d=min(d,boxEdge(p.xy-float2(253,-111),float2(18.5,15.5),5.9));
           float depth=smoothstep(-14,16,p.z);
           float lining=smoothstep(-8.1,-3.1,p.z);
           float occ=1-smoothstep(-4,-1,d);
           float shade=1-.58*depth-.15*lining;
           float3 rim=lit*(.83+.125*saturate(-n.y))+.035;
           rim*=1-.19*saturate(n.y);
           // The lower wall picks up diffuse bounce from the shelf. Preserve
           // separation of the dark liner, socket floor and actual bevel.
           float3 bounce=float3(.076,.083,.10)*(.81+.28*saturate(n.y))*(1-.66*depth);
           float3 pocket=lerp(rim,lit*shade*float3(.81,.86,.94)+bounce,saturate(lining+.17*depth));
           lit=lerp(lit,pocket,occ);
           if(p.x>231 && p.x<275 && p.y< -94 && p.y> -128 && p.z< -2.8 && p.z> -15)
              lit=lerp(lit,lit*.45+float3(.133,.135,.142),.8);
           if(p.z< -7&&p.z> -11&&peak<.17&&d>1)lit*=.86;
       }
       lit=min(lit,.789)+.211*(1-exp(-max(0,lit-.789)/.211));
       lit=lerp(lit,float3(.74,.82,.86),.06*smoothstep(3,9,distance(i.world,_WorldSpaceCameraPos.xyz)));
       return float4(saturate(lit),1);
   }
   ENDCG
  }
  Pass
  {
    Tags { "LightMode"="ShadowCaster" }
    ZWrite On ZTest LEqual
    CGPROGRAM
    #pragma vertex vert
    #pragma fragment frag
    #pragma multi_compile_shadowcaster
    #pragma multi_compile_instancing
    #include "UnityCG.cginc"
    struct v2f {V2F_SHADOW_CASTER;UNITY_VERTEX_OUTPUT_STEREO};
    v2f vert(appdata_base v){
        v2f o;UNITY_SETUP_INSTANCE_ID(v);UNITY_INITIALIZE_OUTPUT(v2f,o);
        UNITY_INITIALIZE_VERTEX_OUTPUT_STEREO(o);TRANSFER_SHADOW_CASTER_NORMALOFFSET(o);return o;
    }
    float4 frag(v2f i):SV_Target{SHADOW_CASTER_FRAGMENT(i)}
    ENDCG
  }
 }
}
