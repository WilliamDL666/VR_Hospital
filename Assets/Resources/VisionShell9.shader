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
   #include "Realism9.cginc"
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
   float glint(float3 v,float3 n,float3 l){
       float d=saturate(dot(normalize(l+v),n));
       float d2=d*d;
       return pow(d2,10)*.063 + pow(d2,78)*.16;
   }
   float3 ceiling(float3 r){
       float strip=1-smoothstep(.022,.17,abs(r.y-.52+.075*r.x));
       float rail=1-smoothstep(.010,.12,abs(r.y+.55-.07*r.x));
       float edge=1-smoothstep(.06,.25,abs(r.x+.67));
       return (.33*strip+.18*rail+.18*edge)*float3(.97,.995,1);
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
       if(i.color.a>.85)return float4(emit9(c),1);
       float peak=max(max(c.r,c.g),c.b);
       float chrome=smoothstep(.29,.61,peak)*(1-smoothstep(.77,.90,peak))*(1-smoothstep(.10,.2,peak-min(min(c.r,c.g),c.b)));
       float matte=1-chrome;
       float fres=pow(saturate(1-dot(n,v)),3.9);
       float3 key=normalize(float3(-.52,.68,-.81));
       float3 fill=normalize(float3(.78,.53,-.39));
       float3 lit=c*(float3(.63,.646,.68)+n.y*.16+float3(.306,.30,.296)*saturate(dot(n,key))+.11*saturate(dot(n,fill)));
       if(probeLive9()){
           // Chrome trims and moulded housings mirror the actual room instead of a painted ceiling strip.
           float nv=saturate(dot(n,v));
           float rough=lerp(lerp(.36,.2,1-smoothstep(.12,.3,peak)),.2,chrome);
           float3 F=fresnel9(lerp(float3(.045,.045,.045),c*.8+.13,chrome),nv,rough);
           float3 rs=reflect(-v,normalize(n+ripple9(i.local)*.003));
           lit=lit*(1-.88*chrome)*(1-F*(1-chrome))+probe9(i.world,rs,rough)*F*saturate(1+1.6*dot(rs,n));
           lit+=(glint(v,n,key)+glint(v,n,fill)*.81)*.45;
       }else{
       lit=lerp(lit,lit*(.69+.22*(r.y+.35))+ceiling(r)*.73+.112,chrome);
       lit+=glint(v,n,key)+glint(v,n,fill)*.81+fres*float3(.086,.105,.135);
       }
       float shadow=1;
       if(_Type<1.5){
           float black=1-smoothstep(.14,.37,peak);
           float slope=1-smoothstep(.03,.37,abs(r.x+r.y*.23+.25));
           lit+=black*(.015+.037*slope+.034*saturate(p.y/240+.45));
           lit+=black*ceiling(r)*.095;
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
           shadow*=1-.41*smoothstep(3,158,p.z);
           shadow*=1-.14*smoothstep(.72,1,abs(p.y)/(_Type<.5?156:121));
           lit+=float3(.045,.044,.04)*saturate(abs(n.y))*.67;
       }
       if(_Type==2)lit+=ceiling(r)*.205;
       lit*=shadow;
       if(_Type<.5 && p.z<20){
           // All recesses are open meshes. Attenuation follows the actual wall depth.
           float d=min(min(boxEdge(p.xy-float2(-227,55),float2(52,25.5),24),
                       boxEdge(p.xy-float2(-227,-30),float2(54.5,34),31)),
                       min(boxEdge(p.xy-float2(214,56),float2(59,25.5),16),
                       boxEdge(p.xy-float2(218,-47),float2(63.5,23),13)));
           d=min(d,boxEdge(p.xy-float2(253,-111),float2(18.5,15.5),5.9));
           float depth=smoothstep(-14,14,p.z);
           float lining=smoothstep(-8.1,-3.1,p.z);
           float occ=1-smoothstep(-4,-1,d);
           float shade=1-.68*depth-.17*lining;
           float3 rim=lit*(.79+.15*saturate(-n.y))+.04;
           float3 shadowTint=float3(.085,.092,.105);
           rim*=1-.235*saturate(n.y);
           float3 pocket=lerp(rim,lit*shade*float3(.78,.79,.86),saturate(lining+.17*depth));
           lit=lerp(lit,pocket+shadowTint*lining*(1-.56*depth),occ);
           if(p.x>231 && p.x<275 && p.y< -94 && p.y> -128 && p.z< -2.8 && p.z> -15)
              lit=lerp(lit,lit*.45+float3(.133,.135,.142),.8);
           if(p.z< -7&&p.z> -11&&peak<.17&&d>1)lit*=.86;
           float2 grain=floor(p.xy*13);
           lit+=.012*(frac(52.982*frac(dot(grain,float2(.06711056,.00583715))))-.5);
       }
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
