Shader "Nursing/Sterile Film" {
 Properties { _MainTex ("Clear wrap",2D)="white"{} }
 SubShader {
  Tags { "Queue"="Transparent" "RenderType"="Transparent" "IgnoreProjector"="True" }
  ZWrite Off Cull Off Blend SrcAlpha OneMinusSrcAlpha
  Pass {
   CGPROGRAM
   #pragma target 3.0
   #pragma vertex vert
   #pragma fragment frag
   #pragma multi_compile_instancing
   #include "UnityCG.cginc"
   sampler2D _MainTex;
   struct Interpolant {
      float4 pos:SV_POSITION;
      float2 uv:TEXCOORD0;
      float3 n:TEXCOORD1;
      float3 view:TEXCOORD2;
      UNITY_VERTEX_OUTPUT_STEREO
   };
   Interpolant vert(appdata_base v){
      Interpolant o;
      UNITY_SETUP_INSTANCE_ID(v);
      UNITY_INITIALIZE_OUTPUT(Interpolant,o);
      UNITY_INITIALIZE_VERTEX_OUTPUT_STEREO(o);
      o.pos=UnityObjectToClipPos(v.vertex);
      o.uv=v.texcoord.xy;
      o.n=UnityObjectToWorldNormal(v.normal);
      o.view=WorldSpaceViewDir(v.vertex);
      return o;
   }
   float4 frag(Interpolant i):SV_Target {
      UNITY_SETUP_STEREO_EYE_INDEX_POST_VERTEX(i);
      float4 film=tex2D(_MainTex,i.uv);
      float3 n=normalize(i.n),v=normalize(i.view);
      float edge=1-saturate(abs(dot(n,v)));
      float3 r=reflect(-v,n);
      float2 rim=min(i.uv,1-i.uv);
      float border=min(rim.x,rim.y);
      float2 pixel=fwidth(i.uv);
      float embossed=.5+.5*cos(975*border);
      float seam=1-smoothstep(.008,.038,border);
      float ridge=embossed*seam*saturate(1-240*max(pixel.x,pixel.y));
      float glint=1-smoothstep(.017,.19,abs(r.y+.32*r.x-.54));
      glint*=glint;
      float alpha=film.a*.63+.071*edge*edge+.145*glint+.042*seam+.08*ridge;
      // Keep the transparent patch readable through the sheen at grazing angles.
      return float4(lerp(film.rgb,float3(.979,.993,1),.64*glint+.31*ridge),min(.56,alpha));
   }
   ENDCG
  }
 }
}
