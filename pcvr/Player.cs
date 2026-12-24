// Windows 10/11. A read-only, process-local host for the packaged WebXR build.
// No extraction, remote clients, admin rights, permanent service or system changes.
using System;
using System.IO;
using System.Text;
using System.Diagnostics;
using System.Net;
using System.Net.Sockets;
using System.Threading;
using System.Reflection;
using System.Collections.Generic;
using System.IO.Compression;
using System.Windows.Forms;
using Microsoft.Win32;
[assembly: AssemblyTitle("手术护理实训 · PICO 串流")]
[assembly: AssemblyProduct("机器人手术护理实训 PC VR")]
[assembly: AssemblyVersion("1.40.0.0")]

static class Player {
    const string Title = "机器人手术护理实训 · PICO 串流";
    const int Port = 18340;
    static readonly Dictionary<string,byte[]> files = new Dictionary<string,byte[]>(StringComparer.Ordinal);
    static readonly string route = "/" + Guid.NewGuid().ToString("N") + "/";
    static readonly SemaphoreSlim slots = new SemaphoreSlim(18,18);
    static string host;
    static int streams;
    static long until;
    static bool test;
    static readonly Stopwatch timer = Stopwatch.StartNew();
    static void Keep(int seconds) { Interlocked.Exchange(ref until, timer.ElapsedMilliseconds + seconds * 1000L); }

    static bool Running(string key) {
        Process[] list = Process.GetProcessesByName(key);
        foreach (Process p in list) p.Dispose();
        return list.Length > 0;
    }
    static string Runtime() {
        const string name = @"\SOFTWARE\Khronos\OpenXR\1";
        string path = (string)(Registry.GetValue("HKEY_CURRENT_USER"+name,"ActiveRuntime",null)
            ?? Registry.GetValue("HKEY_LOCAL_MACHINE"+name,"ActiveRuntime",""));
        return !File.Exists(path) ? "missing" :
          (Path.GetFileName(path).StartsWith("steamxr",StringComparison.OrdinalIgnoreCase) ? "steam" : "other");
    }
    static string FindPico() {
        foreach (RegistryKey root in new RegistryKey[]{Registry.CurrentUser,Registry.LocalMachine}) {
            foreach (string key in new string[]{@"SOFTWARE\Microsoft\Windows\CurrentVersion\Uninstall",
                @"SOFTWARE\WOW6432Node\Microsoft\Windows\CurrentVersion\Uninstall"}) {
                using (var apps=root.OpenSubKey(key)) {
                    if(apps==null) continue;
                    foreach (string child in apps.GetSubKeyNames()) using (var item=apps.OpenSubKey(child)){
                        if(item==null || Convert.ToString(item.GetValue("DisplayName"))!="PICO Connect")continue;
                        string icon=Convert.ToString(item.GetValue("DisplayIcon"));
                        int cut=icon.LastIndexOf(',');
                        if(cut>=0) icon=icon.Substring(0,cut);
                        string path=icon.Trim(' ','"');
                        if(Path.IsPathRooted(path)&&!path.StartsWith(@"\\")&&
                           Path.GetFileName(path).Equals("PICO Connect.exe",StringComparison.OrdinalIgnoreCase)&&File.Exists(path))return path;
                    }
                }
            }
        }
        return null;
    }
    static string Browser(bool edge) {
        foreach(bool preferEdge in new[]{edge,!edge}) {
            string exe=preferEdge?@"Microsoft\Edge\Application\msedge.exe":@"Google\Chrome\Application\chrome.exe";
            foreach(var dir in new[]{Environment.SpecialFolder.ProgramFilesX86,Environment.SpecialFolder.ProgramFiles,Environment.SpecialFolder.LocalApplicationData}) {
                string p=Path.Combine(Environment.GetFolderPath(dir),exe);
                if(File.Exists(p))return p;
            }
        }
        return null;
    }
    static void Launch(string uri, bool chrome, bool native) {
        string pc=Path.Combine(AppDomain.CurrentDomain.BaseDirectory,"Runtime","NursingSteamVR.exe");
        string browser=native&&File.Exists(pc)?pc:Browser(!chrome);
        if(browser==null)throw new Exception("请先安装 Microsoft Edge 或 Google Chrome。");
        if(!Running("PICO Connect")&&!Running("vrserver")){
            try{
                string pico=FindPico();
                if(pico!=null)Process.Start(new ProcessStartInfo(pico){WorkingDirectory=Path.GetDirectoryName(pico),UseShellExecute=false});
            }catch(Exception){ /* The in-game panel also describes manual connection. */ }
        }
        Process.Start(new ProcessStartInfo(browser,browser==pc?uri:"--start-maximized --app="+uri){WorkingDirectory=Path.GetDirectoryName(browser),UseShellExecute=false});
    }
    static void Text(NetworkStream st,string text) {
        var b=Encoding.ASCII.GetBytes(text);st.Write(b,0,b.Length);
    }
    static void Fail(NetworkStream st,string code,string extra="") {
        Text(st,"HTTP/1.1 "+code+"\r\n"+extra+"Content-Length: 0\r\nConnection: close\r\n\r\n");
    }
    static void Presence(NetworkStream st) {
        Interlocked.Increment(ref streams);
        try{
            Text(st,"HTTP/1.1 200 OK\r\nContent-Type: text/event-stream\r\nCache-Control: no-store\r\nConnection: close\r\n\r\n");
            while(true){
                string json="{\"pico\":"+(Running("PICO Connect")?"true":"false")+
                    ",\"steam\":"+(Running("vrserver")?"true":"false")+",\"runtime\":\""+Runtime()+"\"}";
                Text(st,"data: "+json+"\n\n");
                Thread.Sleep(2500);
            }
        }finally{Keep(test?2:25);Interlocked.Decrement(ref streams);}
    }
    static void Serve(TcpClient peer) {
        using(peer)try{
            peer.ReceiveTimeout=3500;peer.SendTimeout=12000;
            var st=peer.GetStream();
            byte[] request=new byte[16384];int n=0;
            while(n<request.Length){
                int next=st.Read(request,n,request.Length-n);if(next==0)return;
                n+=next;
                if(n>=4&&request[n-4]==13&&request[n-3]==10&&request[n-2]==13&&request[n-1]==10)break;
            }
            if(n==request.Length)return;
            string[] lines=Encoding.ASCII.GetString(request,0,n).Split(new[]{"\r\n"},StringSplitOptions.None);
            string[] first=lines[0].Split(' ');
            if(first.Length!=3||(first[0]!="GET"&&first[0]!="HEAD")){Fail(st,"405 Method Not Allowed");return;}
            var fields=new Dictionary<string,string>(StringComparer.OrdinalIgnoreCase);
            for(int i=1;i<lines.Length;i++){
                int sep=lines[i].IndexOf(':');if(sep<1)continue;
                fields[lines[i].Substring(0,sep).Trim()]=lines[i].Substring(sep+1).Trim();
            }
            string h;
            if(!fields.TryGetValue("Host",out h)||h!=host||!first[1].StartsWith(route,StringComparison.Ordinal)
              ||(fields.TryGetValue("Origin",out h)&&h!="http://"+host)){Fail(st,"404 Not Found");return;}
            string path=first[1].Substring(route.Length);
            if(path=="live"&&first[0]=="GET"){Presence(st);return;}
            if(path=="")path="index.html";
            byte[] data;
            if(!files.TryGetValue(path,out data)){Fail(st,"404 Not Found");return;}
            bool movie=path.EndsWith(".mp4");
            string type=movie?"video/mp4":path=="index.html"?"text/html; charset=utf-8":"application/octet-stream";
            int start=0,end=data.Length-1;
            bool partial=movie&&fields.ContainsKey("Range");
            if(partial){
                string spec=fields["Range"];
                var nums=spec.StartsWith("bytes=")?spec.Substring(6).Split('-'):new string[0];
                if(nums.Length!=2||!Int32.TryParse(nums[0],out start)||start<0||start>end||
                   (nums[1].Length>0&&(!Int32.TryParse(nums[1],out end)||end<start))){
                    Fail(st,"416 Range Not Satisfiable","Content-Range: bytes */"+data.Length+"\r\n");return;
                }
                end=Math.Min(end,data.Length-1);
            }
            int count=end-start+1;
            Text(st,"HTTP/1.1 "+(partial?"206 Partial Content":"200 OK")+"\r\nContent-Type: "+type+
                "\r\nCache-Control: no-store\r\nConnection: close\r\nX-Content-Type-Options: nosniff\r\nReferrer-Policy: no-referrer\r\n"+
                "X-Frame-Options: DENY\r\nCross-Origin-Resource-Policy: same-origin\r\n"+
                (movie?"Accept-Ranges: bytes\r\n":"")+
                (partial?"Content-Range: bytes "+start+"-"+end+"/"+data.Length+"\r\n":"")+
                "Content-Length: "+count+"\r\n\r\n");
            if(first[0]=="GET")st.Write(data,start,count);
        }catch(IOException){}catch(SocketException){}catch(ObjectDisposedException){}
        finally{slots.Release();}
    }
    [STAThread]
    static int Main(string[] args){
        test=Array.IndexOf(args,"--test")>=0;
        TcpListener listener=null;
        try{
            if(Array.IndexOf(args,"--check")>=0){
                Console.WriteLine("PICO="+(FindPico()!=null)+" SteamXR="+Runtime()+" Browser="+(Browser(true)!=null));
                return 0;
            }
            using(var raw=Assembly.GetExecutingAssembly().GetManifestResourceStream("training"))
            using(var pack=new ZipArchive(raw,ZipArchiveMode.Read)){
                foreach(var f in pack.Entries)using(var source=f.Open())using(var output=new MemoryStream()){
                    source.CopyTo(output);files.Add(f.FullName,output.ToArray());
                }
            }
            listener=new TcpListener(IPAddress.Loopback,test?0:Port);listener.ExclusiveAddressUse=true;
            listener.Start();
            host="127.0.0.1:"+((IPEndPoint)listener.LocalEndpoint).Port;
            string uri="http://"+host+route;
            if(test){Console.WriteLine(uri);Console.Out.Flush();}
            else Launch(uri,Array.IndexOf(args,"--chrome")>=0,Array.IndexOf(args,"--edge")<0&&Array.IndexOf(args,"--chrome")<0);
            Keep(test?140:95);
            while(Volatile.Read(ref streams)>0||timer.ElapsedMilliseconds<Interlocked.Read(ref until)){
                if(!listener.Pending()){Thread.Sleep(48);continue;}
                TcpClient c=listener.AcceptTcpClient();
                if(!slots.Wait(0)){c.Dispose();continue;}
                ThreadPool.QueueUserWorkItem(o=>Serve((TcpClient)o),c);
            }
            return 0;
        }catch(Exception e){
            string why=e is SocketException?"请查看已打开的实训窗口。若刚关闭，请等待 30 秒后重试。":e.Message;
            if(test)Console.Error.WriteLine(why);else MessageBox.Show(why,Title,MessageBoxButtons.OK,MessageBoxIcon.Information);
            return 1;
        }finally{if(listener!=null)listener.Stop();}
    }
}
