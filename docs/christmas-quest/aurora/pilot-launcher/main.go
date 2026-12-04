// Aurora D11 exact pilot preview launcher. Standard library only.
package main
import (
 "crypto/sha256"
 "encoding/hex"
 "fmt"
 "io"
 "log"
 "net"
 "net/http"
 "os"
 "os/exec"
 "path/filepath"
 "runtime"
 "strings"
 "time"
)
const gamePrefix = "/language-skills-hub/konverzace/christmas-quest/"
const gameHash = "3aeb84668cb39d51bc45122523d7d93d292bae0ccbb66282e2845f9ce6577a1d"
var mimeTypes = map[string]string{".html":"text/html; charset=utf-8",".css":"text/css; charset=utf-8",".js":"text/javascript; charset=utf-8",".json":"application/json",".svg":"image/svg+xml",".webp":"image/webp",".jpg":"image/jpeg",".jpeg":"image/jpeg",".png":"image/png",".mp3":"audio/mpeg",".mp4":"video/mp4",".webm":"video/webm",".ico":"image/x-icon",".avif":"image/avif"}
func within(root,target string) bool {rel,err:=filepath.Rel(root,target);return err==nil&&rel!=".."&&!strings.HasPrefix(rel,".."+string(filepath.Separator))&&!filepath.IsAbs(rel)}
func resolvedFile(root,raw string)(string,os.FileInfo,error){
 if raw==""||strings.ContainsAny(raw,"\\:\x00"){return "",nil,fmt.Errorf("invalid path")}
 for _,part:=range strings.Split(raw,"/"){if part==""||part=="."||part==".."||strings.HasSuffix(part,".")||strings.HasSuffix(part," "){return "",nil,fmt.Errorf("invalid path segment")}}
 full:=filepath.Join(root,filepath.FromSlash(raw));if !within(root,full){return "",nil,fmt.Errorf("outside root")}
 actual,err:=filepath.EvalSymlinks(full);if err!=nil{return "",nil,err};if !within(root,actual){return "",nil,fmt.Errorf("outside root")}
 info,err:=os.Stat(actual);if err!=nil{return "",nil,err};if !info.Mode().IsRegular(){return "",nil,fmt.Errorf("not a regular file")};return actual,info,nil
}
func verifyHash(file,expected string)error{
 f,err:=os.Open(file);if err!=nil{return err};defer f.Close()
 h:=sha256.New();if _,err=io.Copy(h,f);err!=nil{return err}
 if hex.EncodeToString(h.Sum(nil))!=expected{return fmt.Errorf("game SHA-256 mismatch; use the original D11 Island pilot ZIP")};return nil
}
func handler(root,host string)http.Handler{
 return http.HandlerFunc(func(w http.ResponseWriter,r *http.Request){
  w.Header().Set("Cache-Control","no-store");w.Header().Set("X-Content-Type-Options","nosniff")
  if r.Host!=host{http.Error(w,"Invalid local host",http.StatusForbidden);return}
  if r.Method!=http.MethodGet&&r.Method!=http.MethodHead{w.Header().Set("Allow","GET, HEAD");http.Error(w,"Method not allowed",http.StatusMethodNotAllowed);return}
  p:=r.URL.Path;if p=="/"{p=gamePrefix+"index.html"};if !strings.HasPrefix(p,gamePrefix){http.NotFound(w,r);return}
  tail:=strings.TrimPrefix(p,gamePrefix);if tail==""{tail="index.html";p=gamePrefix+tail}
  typ,ok:=mimeTypes[strings.ToLower(filepath.Ext(tail))];if !ok{http.NotFound(w,r);return}
  actual,info,err:=resolvedFile(root,strings.TrimPrefix(p,"/"));if err!=nil{http.NotFound(w,r);return}
  gameRoot,err:=filepath.EvalSymlinks(filepath.Join(root,filepath.FromSlash(strings.Trim(gamePrefix,"/"))))
  if err!=nil||!within(root,gameRoot)||!within(gameRoot,actual){http.NotFound(w,r);return}
  f,err:=os.Open(actual);if err!=nil{http.NotFound(w,r);return};defer f.Close()
  w.Header().Set("Content-Type",typ);http.ServeContent(w,r,info.Name(),info.ModTime(),f)
 })
}
func run()error{
 exe,err:=os.Executable();if err!=nil{return err}
 root,err:=filepath.EvalSymlinks(filepath.Join(filepath.Dir(exe),"site"));if err!=nil{return fmt.Errorf("missing site folder: extract the entire D11 Island pilot ZIP before starting: %w",err)}
 root,err=filepath.Abs(root);if err!=nil{return err}
 game,_,err:=resolvedFile(root,strings.TrimPrefix(gamePrefix+"index.html","/"));if err!=nil{return fmt.Errorf("missing game files: %w",err)}
 if err=verifyHash(game,gameHash);err!=nil{return err}
 l,err:=net.Listen("tcp4","127.0.0.1:0");if err!=nil{return err};defer l.Close()
 host:=l.Addr().String();url:="http://"+host+gamePrefix+"index.html"
 s:=&http.Server{Handler:handler(root,host),ReadHeaderTimeout:5*time.Second,ReadTimeout:10*time.Second,IdleTimeout:30*time.Second,MaxHeaderBytes:16384}
 fmt.Println("AURORA D11 - Island pilot local preview");fmt.Println("Exact game SHA-256 verified. No installation or external access.")
 fmt.Println("Open this URL in your browser:");fmt.Println(url);fmt.Println("Close this window (or press Ctrl+C) to stop the local server.")
 if runtime.GOOS=="windows"&&!(len(os.Args)==2&&os.Args[1]=="--no-browser"){
  win:=os.Getenv("SystemRoot");if win==""{win="C:\\Windows"}
  if err:=exec.Command(filepath.Join(win,"System32","rundll32.exe"),"url.dll,FileProtocolHandler",url).Start();err!=nil{fmt.Println("Automatic browser launch failed. Copy the URL above into your browser.")}
 }
 return s.Serve(l)
}
func main(){if err:=run();err!=nil&&err!=http.ErrServerClosed{log.Print(err);fmt.Println("Press Enter to close.");fmt.Scanln();os.Exit(1)}}
