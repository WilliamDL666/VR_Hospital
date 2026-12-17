Shader "Nursing/Overlay" {
 Properties {[PerRendererData] _MainTex ("Texture",2D)="white"{} _Color ("Color",Color)=(1,1,1,1)}
 SubShader{
 Tags {"Queue"="Overlay" "IgnoreProjector"="True" "RenderType"="Transparent" "CanUseSpriteAtlas"="True"}
 Cull Off ZWrite Off ZTest Always Blend SrcAlpha OneMinusSrcAlpha
 Pass{
  CGPROGRAM
  #pragma vertex vert
  #pragma fragment frag
  #pragma multi_compile_instancing
  #include "UnityCG.cginc"
  sampler2D _MainTex; fixed4 _Color; fixed4 _TextureSampleAdd;
  struct app {float4 pos:POSITION;fixed4 color:COLOR;float2 uv:TEXCOORD0;UNITY_VERTEX_INPUT_INSTANCE_ID};
  struct outp {float4 pos:SV_POSITION;fixed4 color:COLOR;float2 uv:TEXCOORD0;UNITY_VERTEX_OUTPUT_STEREO};
  outp vert(app v){
    outp o;
    UNITY_SETUP_INSTANCE_ID(v);
    UNITY_INITIALIZE_OUTPUT(outp,o);
    UNITY_INITIALIZE_VERTEX_OUTPUT_STEREO(o);
    o.pos=UnityObjectToClipPos(v.pos);o.uv=v.uv;o.color=v.color*_Color;return o;
  }
  fixed4 frag(outp i):SV_Target{return (tex2D(_MainTex,i.uv)+_TextureSampleAdd)*i.color;}
  ENDCG
 }
 }
}
