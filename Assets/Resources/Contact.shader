Shader "Nursing/Contact"{
Properties{_MainTex ("Base",2D)="white"{}}
SubShader{
 Cull Off ZWrite Off ZTest Always
 CGINCLUDE
 #include "UnityCG.cginc"
 sampler2D _MainTex,_Shade;
 UNITY_DECLARE_DEPTH_TEXTURE(_CameraDepthTexture);
 float4 _MainTex_TexelSize,_ShadeParams;
 float _StudioOR;
 float zeye(float2 p){return LinearEyeDepth(SAMPLE_DEPTH_TEXTURE(_CameraDepthTexture,p));}
 float2 duv(float2 uv){
 #if UNITY_UV_STARTS_AT_TOP
 if(_MainTex_TexelSize.y<0) uv.y=1-uv.y;
 #endif
 return uv;
 }
 float3 viewpt(float2 p,float z){return float3((p*2-1)*float2(1/UNITY_MATRIX_P._m00,1/UNITY_MATRIX_P._m11)*z,z);}
 float3 screenPosition(float2 p){return viewpt(p,zeye(p));}
 float3 grad(float2 uv,float3 p,float2 delta){
    float3 a=screenPosition(uv+delta)-p,b=p-screenPosition(uv-delta);
    return abs(a.z)<abs(b.z)?a:b;
 }
 float2 ao(v2f_img inp):SV_Target{
   float2 uv=duv(inp.uv),px=abs(_MainTex_TexelSize.xy);
   uv=(floor(uv/px+.125)+.5)*px;
   float3 p=screenPosition(uv);if(p.z>18)return float2(1,p.z);
   float3 raw=cross(grad(uv,p,float2(0,px.y*2)),grad(uv,p,float2(px.x*2,0)));
   float3 n=raw*rsqrt(max(dot(raw,raw),1e-16));
   if(n.z>0)n=-n;
   float ratio=min(.20,max(.015,.103/p.z));
   float2 sp=ratio*float2(abs(UNITY_MATRIX_P._m00),abs(UNITY_MATRIX_P._m11));
   float t=frac(dot(floor(inp.uv*_ShadeParams.xy),float2(.25,.5)))*3.14;
   float2 ray=float2(cos(t),sin(t));float sum=0;
   [unroll]for(int k=0;k<12;k++){
     // Concentrate taps at wheel and cabinet contacts without adding depth reads.
     float u=(k+.5)/12;
     float2 delta=ray*sp*(.018+u*(.52+.46*u));
     float2 sn=(floor((uv+delta)/px)+.5)*px;
     float3 v=screenPosition(saturate(sn))-p;
     float d2=dot(v,v);
     float border=saturate(36*min(min(sn.x,sn.y),min(1-sn.x,1-sn.y)));
     sum+=border*saturate((dot(n,v)-.0018)*rsqrt(d2+.000022)-.065)*saturate(1-d2*11);
     ray=mul(float2x2(-.73737,-.67549,.67549,-.73737),ray);
   }
   return float2(clamp(1-sum*.147,.50,1),p.z);
 }
 fixed4 blend(v2f_img inp):SV_Target{
   float2 p=inp.uv;
   float depth=zeye(duv(p));
   float sum=0,weight=.001;
   [unroll]for(int k=-1;k<=1;k++)[unroll]for(int j=-1;j<=1;j++){
     float2 v=tex2D(_Shade,p+float2(k,j)*_ShadeParams.zw).rg;
     float w=rcp(1+abs(depth-v.g)*56)/(1+.45*(k*k+j*j));
     sum+=v.x*w;weight+=w;
   }
   float3 c=tex2D(_MainTex,p).rgb;
   if(_StudioOR>1.5){
     float2 s=abs(_MainTex_TexelSize.xy)*min(2.1,.00146*_ScreenParams.x);
     float2 a=s*float2(.71,.45),b=s*float2(.45,-.71);
     float3 distant=(tex2D(_MainTex,p+a).rgb+tex2D(_MainTex,p-a).rgb+
                      tex2D(_MainTex,p+b).rgb+tex2D(_MainTex,p-b).rgb)*.25;
     c=lerp(c,distant,.77*smoothstep(3.02,5.1,depth));
     c=lerp(c,float3(.645,.70,.737),.087*smoothstep(3.23,6.92,depth));
   }
   float vignette=dot(p-.5,p-.5);
   return fixed4(c*((sum+.001)/weight)*(1.034-.129*vignette),1);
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
