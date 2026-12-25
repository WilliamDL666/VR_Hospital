"""Package the current offline site into a .NET Framework Windows x64 player."""
from pathlib import Path
from zipfile import ZipFile, ZIP_STORED, ZIP_DEFLATED
import os, subprocess, shutil, hashlib

source=Path(__file__).resolve().parent
root=source.parent
out=root/'outputs'
temp=root/'qa'/'pcvr'
temp.mkdir(exist_ok=True,parents=True)
def read(file):
    return (source/file).read_text('utf-8-sig')
def run(args):
    return subprocess.run(args,cwd=temp,check=True,creationflags=subprocess.CREATE_NO_WINDOW)
web=out/'机器人手术护理实训-网站部署包.zip'
pack=temp/'pcvr.data'
run(['node','--check',str(source/'bridge.js')])
run(['node','--check',str(source/'native.js')])
with ZipFile(web) as player,ZipFile(pack,'w') as final:
    assert player.testzip() is None
    page=player.read('index.html').decode('utf-8')
    assert 'window.pcvrPlayer?.ready(startVR)' in page
    assert 'window.qa=' not in page and 'makeStaffEntrance' in page
    assert page.count('</main>')==1
    assert sum(f.endswith('.mp4') for f in player.namelist())==3
    page=page.replace('机器人手术护理实训 · 网页版</title>', '手术护理实训 · PICO 串流 41</title><link rel="icon" href="data:,">')
    page=page.replace('</main>','</main>\n'+read('lobby.html')+'\n<script>'+read('native.js')+';\n'+read('bridge.js')+'</script>\n',1)
    final.writestr('index.html',page.encode('utf-8'),compress_type=ZIP_DEFLATED)
    for name in player.namelist():
        if name=='index.html':
            continue
        assert name.startswith(('media/','data/')) and name.endswith(('.mp4','.bin'))
        final.writestr(name,player.read(name),compress_type=ZIP_STORED)
with ZipFile(pack) as z:
    assert z.testzip() is None

# Small original application icon drawn in Windows using the same pulse/cross
# motif as the game HUD. No external app or icon download is required.
icon=r"""
$ErrorActionPreference='Stop'
Add-Type -AssemblyName System.Drawing
$bitmap=[System.Drawing.Bitmap]::new(128,128)
$g=[System.Drawing.Graphics]::FromImage($bitmap)
$g.SmoothingMode='AntiAlias'
$path=[System.Drawing.Drawing2D.GraphicsPath]::new()
$path.AddArc(3,3,34,34,180,90)
$path.AddArc(91,3,34,34,270,90)
$path.AddArc(91,91,34,34,0,90)
$path.AddArc(3,91,34,34,90,90)
$path.CloseFigure()
$g.FillPath([System.Drawing.SolidBrush]::new([System.Drawing.Color]::FromArgb(12,43,59)),$path)
$pen=[System.Drawing.Pen]::new([System.Drawing.Color]::FromArgb(116,242,218),8)
$pen.LineJoin='Round'
function Draw-Contour($coords) {
 $pts=for($i=0;$i -lt $coords.Count;$i+=2){[System.Drawing.Point]::new($coords[$i],$coords[$i+1])}
 $g.DrawLines($pen,[System.Drawing.Point[]]$pts)
}
Draw-Contour @(46,18,82,18,82,46,110,46,110,82,82,82,82,110,46,110,46,82,18,82,18,46,46,46,46,18)
$pen.Width=6
Draw-Contour @(18,64,43,64,54,54,68,74,79,64,110,64)
$ico=[System.Drawing.Icon]::FromHandle($bitmap.GetHicon())
$stream=[System.IO.File]::Create([System.IO.Path]::GetFullPath('player.ico'))
try{$ico.Save($stream)}finally{$stream.Dispose();$ico.Dispose();$bitmap.Dispose();$g.Dispose()}
"""
run(['powershell.exe','-NoProfile','-NonInteractive','-Command',icon])
csc=Path(os.environ['WINDIR'])/'Microsoft.NET'/'Framework64'/'v4.0.30319'/'csc.exe'
run([str(csc),'/nologo','/codepage:65001','/platform:x64','/optimize+','/target:winexe',
     '/r:System.Windows.Forms.dll','/r:System.IO.Compression.dll',
     '/win32icon:player.ico','/resource:pcvr.data,training','/out:Player.exe',str(source/'Player.cs')])
target=out/'手术护理实训-PICO串流版.exe'
shutil.copyfile(temp/'Player.exe',target)
print(target.name,target.stat().st_size,hashlib.sha256(target.read_bytes()).hexdigest()[:12])
