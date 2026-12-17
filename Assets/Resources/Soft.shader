Shader "Nursing/Soft" {
 Properties { _MainTex ("Albedo",2D)="white"{} _Color("Tint",Color)=(1,1,1,1)}
 SubShader{
  Tags {"Queue"="Transparent" "RenderType"="Transparent"}
  ZWrite Off Cull Off Blend SrcAlpha OneMinusSrcAlpha
  Pass{
   CGPROGRAM
   #pragma vertex vert
   #pragma fragment frag
   #pragma multi_compile_instancing
   #include "UnityCG.cginc"
   sampler2D _MainTex;fixed4 _Color;
   struct io {float4 pos:SV_POSITION;float2 uv:TEXCOORD0;UNITY_VERTEX_OUTPUT_STEREO};
   io vert(appdata_base v){
      io o;
      UNITY_SETUP_INSTANCE_ID(v);
      UNITY_INITIALIZE_OUTPUT(io,o);
      UNITY_INITIALIZE_VERTEX_OUTPUT_STEREO(o);
      o.pos=UnityObjectToClipPos(v.vertex);o.uv=v.texcoord;return o;
   }
   fixed4 frag(io i):SV_Target{return tex2D(_MainTex,i.uv)*_Color;}
   ENDCG
  }
 }
}
