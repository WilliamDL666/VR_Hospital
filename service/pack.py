"""Package the exact static build with a fresh server, never its database."""
from pathlib import Path
import zipfile
import os
root=Path(__file__).resolve().parent
out=root.parent/'outputs'
target=out/'机器人手术护理实训-自有成绩服务.zip'
draft=target.with_suffix('.tmp')
with zipfile.ZipFile(out/'机器人手术护理实训-网站部署包.zip') as site, zipfile.ZipFile(draft,'w') as package:
    for member in site.infolist():
        assert member.filename=='index.html' or member.filename.startswith(('media/','data/'))
        package.writestr('site/'+member.filename,site.read(member),compress_type=member.compress_type)
    for file in ('server.py','README.md'):
        package.write(root/file,file)
    package.writestr('启动成绩服务.cmd', b'@echo off\r\ncd /d "%~dp0"\r\nwhere py >nul 2>nul\r\nif errorlevel 1 (python server.py) else (py -3 server.py)\r\npause\r\n')
with zipfile.ZipFile(draft) as pkg:
    assert pkg.testzip() is None
os.replace(draft,target)
print(target,target.stat().st_size)
