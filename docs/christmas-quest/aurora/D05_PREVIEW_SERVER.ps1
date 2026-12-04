param([int]$Port=0,[switch]$NoBrowser)
$ErrorActionPreference='Stop'
$root=Join-Path $PSScriptRoot 'site'
if(-not (Test-Path -LiteralPath (Join-Path $root 'language-skills-hub/konverzace/christmas-quest/index.html') -PathType Leaf)){throw 'Missing extracted preview files.'}
Add-Type -TypeDefinition @'
using System;
using System.IO;
using System.Net;
using System.Net.Sockets;
using System.Text;
using System.Threading;
using System.Diagnostics;
using System.Globalization;
using System.Collections.Generic;

public static class AuroraPreview {
 static readonly Dictionary<string,string> Types=new Dictionary<string,string>(StringComparer.OrdinalIgnoreCase){
  {".html","text/html; charset=utf-8"},{".css","text/css; charset=utf-8"},{".js","text/javascript; charset=utf-8"},{".json","application/json"},{".svg","image/svg+xml"},{".webp","image/webp"},{".jpg","image/jpeg"},{".jpeg","image/jpeg"},{".png","image/png"},{".mp3","audio/mpeg"},{".mp4","video/mp4"},{".webm","video/webm"}
 };
 static void Header(Stream s,int code,string reason,long length,string type,string extra){
  string h="HTTP/1.1 "+code+" "+reason+"\r\nConnection: close\r\nContent-Length: "+length.ToString(CultureInfo.InvariantCulture)+"\r\nContent-Type: "+type+"\r\nCache-Control: no-store\r\nX-Content-Type-Options: nosniff\r\n"+extra+"\r\n";
  byte[] b=Encoding.ASCII.GetBytes(h);s.Write(b,0,b.Length);
 }
 static void Serve(TcpClient c,string root){
  using(c){
   c.ReceiveTimeout=4000;c.SendTimeout=15000;
   try{
    using(NetworkStream s=c.GetStream()){
     byte[] h=new byte[16384];int n=0;
     while(n<h.Length){int v=s.ReadByte();if(v<0)return;h[n++]=(byte)v;if(n>=4&&h[n-4]==13&&h[n-3]==10&&h[n-2]==13&&h[n-1]==10)break;}
     if(n==h.Length){Header(s,431,"Request Header Fields Too Large",0,"text/plain","");return;}
     string[] lines=Encoding.ASCII.GetString(h,0,n).Split(new string[]{"\r\n"},StringSplitOptions.None);
     string[] parts=lines[0].Split(' ');
     if(parts.Length!=3||(!parts[0].Equals("GET")&&!parts[0].Equals("HEAD"))){Header(s,405,"Method Not Allowed",0,"text/plain","Allow: GET, HEAD\r\n");return;}
     bool head=parts[0]=="HEAD";
     string raw=parts[1].Split('?')[0];if(!raw.StartsWith("/")||raw.StartsWith("//")){Header(s,400,"Bad Request",0,"text/plain","");return;}
     string rel=Uri.UnescapeDataString(raw.Substring(1));
     if(rel.Contains("\\")||rel.Contains(":")||rel.Contains("\0")){Header(s,403,"Forbidden",0,"text/plain","");return;}
     foreach(string segment in rel.Split('/')){if(segment==".."||segment=="."){Header(s,403,"Forbidden",0,"text/plain","");return;}}
     if(rel.Length==0)rel="language-skills-hub/konverzace/christmas-quest/index.html";
     string file=Path.GetFullPath(Path.Combine(root,rel.Replace('/',Path.DirectorySeparatorChar)));
     if(!file.StartsWith(root+Path.DirectorySeparatorChar,StringComparison.OrdinalIgnoreCase)||!File.Exists(file)){Header(s,404,"Not Found",0,"text/plain","");return;}
     string type;if(!Types.TryGetValue(Path.GetExtension(file),out type)){Header(s,404,"Not Found",0,"text/plain","");return;}
     using(FileStream f=File.OpenRead(file)){
      long total=f.Length,start=0,end=total-1;bool partial=false;
      foreach(string l in lines){
       if(!l.StartsWith("Range:",StringComparison.OrdinalIgnoreCase))continue;
       string range=l.Substring(6).Trim();bool valid=range.StartsWith("bytes=")&&!range.Contains(",")&&!partial&&total>0;
       string[] pair=valid?range.Substring(6).Split('-'):new string[0];valid=valid&&pair.Length==2;
       long x=0,y=0;
       if(valid&&pair[0].Length==0){valid=long.TryParse(pair[1],out x)&&x>0;if(valid)start=Math.Max(0,total-x);}
       else if(valid){valid=long.TryParse(pair[0],out x)&&x>=0&&x<total;start=x;if(valid&&pair[1].Length>0){valid=long.TryParse(pair[1],out y)&&y>=x;end=Math.Min(y,total-1);}}
       if(!valid){Header(s,416,"Range Not Satisfiable",0,type,"Content-Range: bytes */"+total+"\r\n");return;}partial=true;
      }
      long length=end-start+1;string extra="Accept-Ranges: bytes\r\n";
      if(partial)extra+="Content-Range: bytes "+start+"-"+end+"/"+total+"\r\n";
      Header(s,partial?206:200,partial?"Partial Content":"OK",length,type,extra);
      if(head)return;f.Position=start;byte[] buffer=new byte[65536];
      while(length>0){int read=f.Read(buffer,0,(int)Math.Min(length,buffer.Length));if(read==0)break;s.Write(buffer,0,read);length-=read;}
     }
    }
   }catch(IOException){}catch(SocketException){}catch(Exception){}
  }
 }
 public static void Run(string root,int port,bool open){
  root=Path.GetFullPath(root).TrimEnd(Path.DirectorySeparatorChar);
  TcpListener server=new TcpListener(IPAddress.Loopback,port);server.Start();
  string url="http://127.0.0.1:"+((IPEndPoint)server.LocalEndpoint).Port+"/language-skills-hub/konverzace/christmas-quest/index.html";
  Console.WriteLine("Aurora D05.1 local preview (loopback only): "+url);Console.WriteLine("Close this window to stop the server. No deployment.");
  if(open)try{Process.Start(new ProcessStartInfo(url){UseShellExecute=true});}catch{Console.WriteLine("Open the URL above in your browser.");}
  try{while(true){TcpClient c=server.AcceptTcpClient();ThreadPool.QueueUserWorkItem(delegate(object state){Serve((TcpClient)state,root);},c);}}finally{server.Stop();}
 }
}
'@ -Language CSharp
[AuroraPreview]::Run($root,$Port,(-not $NoBrowser.IsPresent))
