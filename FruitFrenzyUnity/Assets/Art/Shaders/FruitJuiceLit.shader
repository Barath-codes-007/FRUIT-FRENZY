Shader "FruitFrenzy/FruitJuiceLit"
{
    Properties
    {
        _BaseMap ("Base Map", 2D) = "white" {}
        _BaseColor ("Base Tint", Color) = (1,1,1,1)
        _BumpMap ("Normal Map", 2D) = "bump" {}
        _BumpScale ("Normal Strength", Range(0,2)) = 0.85
        _MaskMap ("Metallic(R) AO(G) Smoothness(A)", 2D) = "gray" {}
        _Smoothness ("Smoothness Multiplier", Range(0,1)) = 1.0
        _Metallic ("Metallic Multiplier", Range(0,1)) = 1.0
        _RimColor ("Rim Light Color", Color) = (1,0.95,0.8,1)
        _RimPower ("Rim Power", Range(0.5,8)) = 3.0
        _RimStrength ("Rim Strength", Range(0,2)) = 0.45
        _FlashAmount ("Hit Flash", Range(0,1)) = 0.0
        _FreezeAmount ("Freeze Tint", Range(0,1)) = 0.0
    }
    SubShader
    {
        Tags { "RenderType"="Opaque" "RenderPipeline"="UniversalPipeline" "Queue"="Geometry" }
        LOD 200

        Pass
        {
            Name "ForwardLit"
            Tags { "LightMode"="UniversalForward" }
            HLSLPROGRAM
            #pragma vertex vert
            #pragma fragment frag
            #pragma multi_compile _ _MAIN_LIGHT_SHADOWS
            #include "Packages/com.unity.render-pipelines.universal/ShaderLibrary/Core.hlsl"
            #include "Packages/com.unity.render-pipelines.universal/ShaderLibrary/Lighting.hlsl"

            TEXTURE2D(_BaseMap); SAMPLER(sampler_BaseMap);
            TEXTURE2D(_BumpMap); SAMPLER(sampler_BumpMap);
            TEXTURE2D(_MaskMap); SAMPLER(sampler_MaskMap);

            CBUFFER_START(UnityPerMaterial)
                float4 _BaseMap_ST;
                half4 _BaseColor;
                half _BumpScale;
                half _Smoothness;
                half _Metallic;
                half4 _RimColor;
                half _RimPower;
                half _RimStrength;
                half _FlashAmount;
                half _FreezeAmount;
            CBUFFER_END

            struct Attributes {
                float4 positionOS : POSITION;
                float3 normalOS   : NORMAL;
                float4 tangentOS  : TANGENT;
                float2 uv         : TEXCOORD0;
            };

            struct Varyings {
                float4 positionCS : SV_POSITION;
                float2 uv         : TEXCOORD0;
                float3 positionWS : TEXCOORD1;
                half3 normalWS    : TEXCOORD2;
                half4 tangentWS   : TEXCOORD3;
            };

            Varyings vert(Attributes v) {
                Varyings o;
                VertexPositionInputs pos = GetVertexPositionInputs(v.positionOS.xyz);
                VertexNormalInputs nrm = GetVertexNormalInputs(v.normalOS, v.tangentOS);
                o.positionCS = pos.positionCS;
                o.positionWS = pos.positionWS;
                o.uv = TRANSFORM_TEX(v.uv, _BaseMap);
                o.normalWS = nrm.normalWS;
                o.tangentWS = half4(nrm.tangentWS, v.tangentOS.w);
                return o;
            }

            half4 frag(Varyings i) : SV_Target {
                half4 albedo = SAMPLE_TEXTURE2D(_BaseMap, sampler_BaseMap, i.uv) * _BaseColor;
                half4 mask = SAMPLE_TEXTURE2D(_MaskMap, sampler_MaskMap, i.uv);
                half3 nTS = UnpackNormalScale(SAMPLE_TEXTURE2D(_BumpMap, sampler_BumpMap, i.uv), _BumpScale);
                half3 bitangent = cross(i.normalWS, i.tangentWS.xyz) * i.tangentWS.w;
                half3 normalWS = normalize(nTS.x * i.tangentWS.xyz + nTS.y * bitangent + nTS.z * i.normalWS);

                half3 viewDir = normalize(GetWorldSpaceViewDir(i.positionWS));
                Light mainLight = GetMainLight();
                half NdotL = saturate(dot(normalWS, mainLight.direction));
                half wrap = saturate((dot(normalWS, mainLight.direction) + 0.35) / 1.35);

                half metallic = saturate(mask.r * _Metallic);
                half ao = saturate(mask.g);
                half smooth = saturate(mask.a * _Smoothness);

                half3 halfVec = normalize(mainLight.direction + viewDir);
                half specPow = exp2(2.0 + smooth * 8.0);
                half spec = pow(saturate(dot(normalWS, halfVec)), specPow) * (0.25 + 0.75 * smooth);

                half rim = pow(1.0 - saturate(dot(normalWS, viewDir)), _RimPower) * _RimStrength;
                half3 ambient = SampleSH(normalWS) * ao * 0.55;
                half3 diffuse = albedo.rgb * (1.0 - metallic * 0.7) * (mainLight.color * wrap + ambient);
                half3 specCol = lerp(half3(1,1,1), albedo.rgb, metallic) * spec * mainLight.color * (0.65 + metallic * 0.65);

                half3 col = diffuse + specCol + _RimColor.rgb * rim;
                col = lerp(col, half3(0.72, 0.92, 1.0), _FreezeAmount * 0.65);
                col = lerp(col, half3(1, 1, 1), _FlashAmount);
                return half4(col, 1.0);
            }
            ENDHLSL
        }
    }
    FallBack "Universal Render Pipeline/Lit"
}
