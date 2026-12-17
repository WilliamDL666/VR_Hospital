Shader "Nursing/Contact"{
Properties{_MainTex ("Base",2D)="white"{}}
SubShader{
 Cull Off ZWrite Off ZTest Always
 CGINCLUDE
 #include "UnityCG.cginc"
 sampler2D _MainTex,_Shade;
 UNITY_DECLARE_DEPTH_TEXTURE(_CameraDepthTexture);
 float4 _MainTex_TexelSize,_ShadeParams,_ContactProjection;
 float _StudioOR;
 float zeye(float2 p){return LinearEyeDepth(SAMPLE_DEPTH_TEXTURE(_CameraDepthTexture,p));}
 float2 duv(float2 uv){
 #if UNITY_UV_STARTS_AT_TOP
 if(_MainTex_TexelSize.y<0) uv.y=1-uv.y;
 #endif
 return uv;
 }
 float3 viewpt(float2 p,float z){return float3((p*2-1)*_ContactProjection.xy*z,z);}
 float3 screenPosition(float2 p){p=saturate(p);return viewpt(p,zeye(p));}
 float3 grad(float2 uv,float3 p,float2 delta){
    float3 a=screenPosition(uv+delta)-p,b=p-screenPosition(uv-delta);
    return abs(a.z)<abs(b.z)?a:b;
 }
 float2 ao(v2f_img inp):SV_Target{
   float2 uv=duv(inp.uv),px=abs(_MainTex_TexelSize.xy);
   uv=(floor(uv/px+.125)+.5)*px;
   float3 p=screenPosition(uv);if(p.z>16||p.z<.025)return float2(1,p.z);
   float3 raw=cross(grad(uv,p,float2(0,px.y*2)),grad(uv,p,float2(px.x*2,0)));
   float3 n=raw*rsqrt(max(dot(raw,raw),1e-16));
   if(n.z>0)n=-n;
   // Two-scale spiral in physical metres. Bound its screen radius on the
   // close inspection cameras to avoid drawing dark contours around tools.
   float radius=min(.214,.062+.089*p.z);
   float2 sp=min(float2(.091,.145),.5*radius*_ContactProjection.zw/p.z);
   float bias=.00093+.00035*p.z;
   float t=frac(dot(floor(inp.uv*_ShadeParams.xy),float2(.25,.5)))*6.283185;
   float2 ray=float2(cos(t),sin(t));float sum=0;
   [unroll]for(int k=0;k<12;k++){
     // Concentrate taps at wheel and cabinet contacts without adding depth reads.
     float u=(k+.5)/12;
     float2 delta=ray*sp*(.016+u*(.45+.534*u));
     float2 sn=(floor((uv+delta)/px)+.5)*px;
     float3 v=screenPosition(saturate(sn))-p;
     float d2=dot(v,v);
     float border=saturate(36*min(min(sn.x,sn.y),min(1-sn.x,1-sn.y)));
     float visibility=saturate((dot(n,v)-bias)*rsqrt(d2+.000013)-.077);
     float falloff=saturate(1-d2/(radius*radius*1.42));
     sum+=border*visibility*falloff;
     ray=mul(float2x2(-.73737,-.67549,.67549,-.73737),ray);
   }
   return float2(max(.605,rcp(1+sum*.19)),p.z);
 }
 fixed4 blend(v2f_img inp):SV_Target{
   float2 p=inp.uv;
   float depth=zeye(duv(p));
   // Depth must remain unfiltered until each sample has been compared against
   // the full-resolution pixel. Bilinear depths mix foreground and background
   // on silhouettes and leave a light seam around thin wheels and railings.
   float2 center=p*_ShadeParams.xy-.5;
   float2 nearest=floor(center+.5);
   float2 sub=center-nearest;
   float sum=.026,weight=.026;
   float invTolerance=rcp(.006+.013*min(7,depth));
   [unroll]for(int k=-1;k<=1;k++)[unroll]for(int j=-1;j<=1;j++){
     float2 d=float2(k,j);
     float2 v=tex2D(_Shade,(nearest+d+.5)*_ShadeParams.zw).rg;
     float z=(depth-v.g)*invTolerance;
     float2 delta=sub-d;
     float w=rcp((1+z*z)*(1+.93*dot(delta,delta)));
     sum+=v.x*w;weight+=w;
   }
   float3 c=tex2D(_MainTex,p).rgb;
   if(_StudioOR>1.5){
     float2 s=abs(_MainTex_TexelSize.xy)*min(2.1,.00146*_ScreenParams.x);
     float2 a=s*float2(.71,.45),b=s*float2(.45,-.71);
     float3 distant=(tex2D(_MainTex,p+a).rgb+tex2D(_MainTex,p-a).rgb+
                      tex2D(_MainTex,p+b).rgb+tex2D(_MainTex,p-b).rgb)*.25;
     c=lerp(c,distant,.48*smoothstep(3.32,5.58,depth));
     c=lerp(c,float3(.645,.70,.737),.044*smoothstep(3.62,7.46,depth));
   }
   float vignette=dot(p-.5,p-.5);
   float occlusion=1-saturate(sum/weight);
   // Opaque pass only. Preserve UI, luminous readouts and paper whites.
   float paper=smoothstep(.81,.982,min(c.r,min(c.g,c.b)));
   float3 transmittance=1-occlusion*float3(.99,.955,.905)*(1-.57*paper);
   return fixed4(c*transmittance*(1-.094*vignette),1);
 }
 ENDCG
 Pass{
 CGPROGRAM
 #pragma target 3.0
 #pragma vertex vert_img
 #pragma fragment ao
 ENDCG
 }
 Pass{
 CGPROGRAM
 #pragma target 3.0
 #pragma vertex vert_img
 #pragma fragment blend
 ENDCG
 }
}
}
