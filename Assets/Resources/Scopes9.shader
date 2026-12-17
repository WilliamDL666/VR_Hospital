Shader "Nursing/InstrumentStudio" {
 Properties { _Color("Tint",Color)=(1,1,1,1) }
 SubShader {
  Tags{"RenderType"="Opaque"}
  Pass {
   CGPROGRAM
   #pragma vertex vert
   #pragma fragment frag
   #pragma multi_compile_instancing
   #pragma target 3.0
   #include "UnityCG.cginc"
   struct Input {float4 p:POSITION;float3 n:NORMAL;float4 col:COLOR;float2 uv:TEXCOORD0;UNITY_VERTEX_INPUT_INSTANCE_ID};
   struct Vary {float4 pos:SV_POSITION;float4 col:COLOR;float3 n:TEXCOORD0;float3 local:TEXCOORD1;float3 eye:TEXCOORD2;float2 uv:TEXCOORD3;UNITY_VERTEX_OUTPUT_STEREO};
   Vary vert(Input v){
     Vary o;
     UNITY_SETUP_INSTANCE_ID(v);
     UNITY_INITIALIZE_OUTPUT(Vary,o);
     UNITY_INITIALIZE_VERTEX_OUTPUT_STEREO(o);
     o.pos=UnityObjectToClipPos(v.p);o.col=v.col;o.uv=v.uv;o.local=v.p.xyz;
     o.n=mul((float3x3)UNITY_MATRIX_V,UnityObjectToWorldNormal(v.n));
     o.eye=-UnityObjectToViewPos(v.p.xyz);return o;
   }
   float grain(float2 v){
     float3 p=frac(v.xyx*float3(.0973,.1137,.1271));p+=dot(p,p.yzx+37.7);return frac((p.x+p.y)*p.z);
   }
   float boxlight(float3 r,float level,float gloss){
     return 1-smoothstep(gloss*.35,gloss,abs(r.y-level));
   }
   float4 frag(Vary i):SV_Target{
     UNITY_SETUP_STEREO_EYE_INDEX_POST_VERTEX(i);
     float3 V=normalize(i.eye),N=normalize(i.n);
     float3 k=normalize(float3(-.46,.77,.59)),f=normalize(float3(.72,.25,.51));
     float3 refl=reflect(-V,N);
     float ao=.74+.26*N.z;
     float3 light=float3(.53,.58,.63)+float3(.40,.395,.38)*saturate(dot(N,k))+.16*saturate(dot(N,f))+.09*N.y;
     float metal=saturate(i.uv.x),rough=i.uv.y;
     float3 base=i.col.rgb;
     if(i.uv.x<-.5){
       float2 q=i.local.xy*724;
       float dotx=cos(q.x*6.283),doty=cos(q.y*6.283);
       float yarn=dotx*doty*.078+.073*(grain(floor(q*1.9))-.5);
       return float4(saturate(base*(light+.11)*(1+yarn*saturate(1-length(fwidth(q))*.42)+.024*(grain(floor(i.pos.xy))-.5))),1);
     }
     float fres=pow(saturate(1-dot(V,N)),4);
     float h1=pow(saturate(dot(normalize(V+k),N)),lerp(290,16,rough));
     float h2=pow(saturate(dot(normalize(V+f),N)),lerp(170,9,rough));
     float3 alb=base*(light+.064)*ao+(h1*.19+h2*.075)*(1.2-rough)+fres*.15;
     float soft=.047+rough*.41;
     float env=.50+.25*refl.y+.075*refl.x;
     env+=boxlight(refl,.44,soft)*.55+boxlight(refl,-.73,soft*.82)*.42+boxlight(refl,.10,soft*.6)*.18;
     env-=boxlight(refl,-.29,.14+rough*.36)*.34;
     env+=.27*(1-smoothstep(.04,.24,abs(refl.x+.76)));
     float3 steel=base*(.18+env*.97)+float3(.88,.95,1.0)*(h1*.67+h2*.32+fres*.18);
     float2 mm=i.local.xy*1000;
     float brushed=grain(floor(mm*float2(15,90)+i.local.z*7500))-.5;
     float fine=grain(floor(mm*61))-.5;
     steel*=.945+.061*brushed+.041*fine;
     if(mm.x< -242 && mm.x> -265 && abs(mm.y)<4.2){
       float low=1-smoothstep(.0013,.0037,abs(i.local.z));
       float hollow=smoothstep(-264,-261,mm.x)*(1-smoothstep(-251,-248,mm.x));
       steel*=1-.41*low*hollow;
       steel+=float3(.128,.12,.121)*saturate(N.z)*smoothstep(.3,3.2,mm.y)*hollow;
     }
     float3 rgb=lerp(alb,steel,metal);
     rgb=min(rgb,.84)+.16*(1-exp(-max(0,rgb-.84)*6.25));
     return float4(saturate(rgb),1);
   }
   ENDCG
  }
 }
}
