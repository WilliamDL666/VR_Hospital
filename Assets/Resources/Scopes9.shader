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
   // Use object-space grain, not screen-space noise. The finish is stable
   // under inspection rotation and uses the same pattern in both eyes.
   float brushedFinish(float2 q){
     float2 footprint=fwidth(q);
     float visible=1-smoothstep(.28,.88,max(footprint.x,footprint.y));
     float2 cell=floor(q),t=frac(q);
     t=t*t*(3-2*t);
     float a=lerp(grain(cell),grain(cell+float2(1,0)),t.x);
     float b=lerp(grain(cell+float2(0,1)),grain(cell+1),t.x);
     return (lerp(a,b,t.y)-.5)*visible;
   }
   float boxlight(float3 r,float level,float gloss){
     return 1-smoothstep(gloss*.35,gloss,abs(r.y-level));
   }
   float4 frag(Vary i):SV_Target{
     UNITY_SETUP_STEREO_EYE_INDEX_POST_VERTEX(i);
     float3 V=normalize(i.eye),N=normalize(i.n);
     float3 k=normalize(float3(-.46,.77,.59)),f=normalize(float3(.72,.25,.51));
     float3 refl=reflect(-V,N);
     // UV stores metal weight and roughness in the sc9 and tri asset library.
     // Widen the reflected light over unresolved screws and pulley edges.
     float nv=saturate(dot(N,V));
     float3 dn=fwidth(N);
     float variance=saturate(dot(dn,dn)*1.8);
     float metal=saturate(i.uv.x),rough=saturate(i.uv.y+.30*variance);
     float3 base=i.col.rgb;
     float3 light=float3(.535,.558,.58)+float3(.403,.391,.375)*saturate(dot(N,k))+.154*saturate(dot(N,f))+.084*N.y;
     float3 mm=i.local*1000;
     if(i.uv.x<-.5){
       float2 q=mm.xy*.724;
       float dotx=cos(q.x*6.283),doty=cos(q.y*6.283);
       float2 area=fwidth(q);
       float yarn=dotx*doty*.073*(1-smoothstep(.20,.51,max(area.x,area.y)));
       return float4(saturate(base*(light+.105)*(1+yarn)),1);
     }
     float fres=pow(1-nv,4);
     float peak=max(base.r,max(base.g,base.b));
     float rubber=(1-smoothstep(.29,.48,peak))*(1-smoothstep(.38,.7,metal));
     float gloss=saturate(1-rough-.15*rubber);
     float h1=pow(saturate(dot(normalize(V+k),N)),18+255*gloss*gloss);
     float h2=pow(saturate(dot(normalize(V+f),N)),12+148*gloss*gloss);
     float gleam=(h1+.53*h2)*(.32+.68*gloss)*(1-.57*variance);
     // Satin plastic housings and rubber cable boots have dielectric highlights.
     float3 alb=base*(light+.045)*(.82+.18*nv);
     alb+=(.154*gleam+.111*fres+.022*boxlight(refl,.49,.25))*(1-.69*rubber);
     alb+=float3(.014,.016,.019)*rubber;

     // Wide overhead diffuser, cool lower bounce and a dark horizon.
     float soft=.072+rough*.37+.12*variance;
     float overhead=boxlight(refl,.48,.15+soft);
     float strips=boxlight(refl,.42,soft)*.37+boxlight(refl,-.70,soft*.92)*.31;
     strips+=.17*(1-smoothstep(.04,.23+soft,abs(refl.x+.76)));
     float env=.61+.21*refl.y-.071*refl.x+.18*overhead;
     env+=strips*(1-.47*variance)+boxlight(refl,.084,soft*.72)*.12;
     env-=.27*boxlight(refl,-.27,.16+rough*.39);
     float3 steel=base*(.145+.884*env+.082*saturate(dot(N,k)));
     steel+=float3(.96,.978,1)*(.46*gleam+.132*fres)*(.32+.68*peak);
     float brush=brushedFinish(float2(.9*mm.x,6.7*mm.y+3.4*mm.z));
     steel*=1+brush*(.074+.047*overhead);
     float3 rgb=lerp(alb,steel,metal);
     // The joint recess sits inside the 8 mm wrist. Radial falloff leaves
     // outer sleeves and the larger endoscope shaft free of a painted stripe.
     float wrist=smoothstep(-265,-261,mm.x)*(1-smoothstep(-249,-246,mm.x));
     float hollow=wrist*(1-smoothstep(1.85,3.82,length(mm.yz)));
     rgb=rgb*(1-.35*hollow)+float3(.019,.021,.024)*hollow;
     rgb=min(rgb,.784)+.216*(1-exp(-max(0,rgb-.784)/.216));
     return float4(saturate(rgb),1);
   }
   ENDCG
  }
 }
}
