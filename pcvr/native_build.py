"""Build and stage the OpenVR / D3D11 host after pcvr/build.py on Win64."""
from pathlib import Path
import glob, hashlib, os, shutil, subprocess, urllib.request, winreg, zipfile

root=Path(__file__).resolve().parent.parent
tmp=root/'qa/native'
tmp.mkdir(parents=True,exist_ok=True)
out=root/'outputs/PICO直连版'
rt=out/'Runtime'
rt.mkdir(parents=True,exist_ok=True)
steam=os.getenv('STEAMVR_PATH')
if not steam:
    with winreg.OpenKey(winreg.HKEY_CURRENT_USER,r'Software\Valve\Steam') as key:
        steam=Path(winreg.QueryValueEx(key,'SteamPath')[0])/'steamapps/common/SteamVR'
vr=Path(steam)/'bin/win64/openvr_api.dll'
if not vr.exists():
    raise FileNotFoundError('Set STEAMVR_PATH to the SteamVR installation folder')
sdk='https://raw.githubusercontent.com/ValveSoftware/openvr/v2.5.1/'
def get(name,url,digest):
    dest=tmp/name
    if not dest.exists():
        with urllib.request.urlopen(url,timeout=60) as response:
            data=response.read()
    else:
        data=dest.read_bytes()
    if hashlib.sha256(data).hexdigest().upper()!=digest:
        raise ValueError('SDK file mismatch: '+name)
    if not dest.exists():dest.write_bytes(data)
    return dest
get('openvr.h',sdk+'headers/openvr.h','94E5545370159C85F87CD6E15DD3739F7C919FC7A6E869F5E4ED463533A07ED0')
get('openvr_api.lib',sdk+'lib/win64/openvr_api.lib','A0BF57C5920F569E8D21AB3E5BC95BAC4B73E2016217F8B5B93495A2A7197BBB')
get('openvr-license.txt',sdk+'LICENSE','F56FF606104D4EF18E617921A75C73AD73B5A1A1D70C69590C29DE16919E04AD')
wv=get('wv.zip','https://api.nuget.org/v3-flatcontainer/microsoft.web.webview2/1.0.2903.40/microsoft.web.webview2.1.0.2903.40.nupkg',
       'EF128016DD1E51C59178C827ED5B8AA3322C57AFA8675D930F8109505542AD74')
with zipfile.ZipFile(wv) as ar:ar.extractall(tmp/'wv')
vs=[p for base in ('ProgramFiles(x86)','ProgramFiles')
    for p in glob.glob(os.environ[base]+r'\Microsoft Visual Studio\2022\*\VC\Auxiliary\Build\vcvars64.bat')]
if not vs:raise FileNotFoundError('Install Visual Studio 2022 C++ build tools')
(tmp/'stereo.rc').write_text('1 ICON "../pcvr/player.ico"\n','ascii')
cmd=(
    'call "'+vs[0]+'" >nul && rc /nologo stereo.rc && '
    r'cl /nologo /EHsc /MT /std:c++17 /O2 /utf-8 /DUNICODE /D_UNICODE /I. /Iwv\build\native\include '
    r'..\..\pcvr\Stereo.cpp stereo.res /link /OUT:NursingSteamVR.exe /SUBSYSTEM:WINDOWS '
    r'wv\build\native\x64\WebView2LoaderStatic.lib openvr_api.lib d3d11.lib dxgi.lib user32.lib '
    'ole32.lib shell32.lib shlwapi.lib version.lib advapi32.lib gdi32.lib')
subprocess.run(cmd,shell=True,check=True,cwd=tmp,creationflags=subprocess.CREATE_NO_WINDOW)
for name in ['NursingSteamVR.exe','openvr-license.txt']:shutil.copyfile(tmp/name,rt/name)
for name in ['LICENSE.txt','NOTICE.txt']:shutil.copyfile(tmp/'wv'/name,rt/('WebView2-'+name))
shutil.copyfile(vr,rt/vr.name)
shutil.copyfile(root/'qa/pcvr/Player.exe',out/'手术护理实训-PICO直连版.exe')
(out/'开始前请读.txt').write_text((root/'pcvr/开始前请读.txt').read_text('utf8'),encoding='utf-8-sig')
print('Ready',out)
