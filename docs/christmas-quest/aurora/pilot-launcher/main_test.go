package main
import("crypto/sha256";"fmt";"io";"net/http";"net/http/httptest";"os";"path/filepath";"strings";"testing")
func fixture(t *testing.T)string{t.Helper();root:=t.TempDir();game:=filepath.Join(root,filepath.FromSlash(strings.Trim(gamePrefix,"/")));if err:=os.MkdirAll(filepath.Join(game,"audio"),0755);err!=nil{t.Fatal(err)}
 for p,b:=range map[string]string{"index.html":"<html>game</html>","audio/sample.mp3":strings.Repeat("a",128),"style.css":"body{}","../other.html":"not game","test.txt":"not public"}{if err:=os.WriteFile(filepath.Join(game,filepath.FromSlash(p)),[]byte(b),0644);err!=nil{t.Fatal(err)}};return root}
func TestServe(t *testing.T){root:=fixture(t);h:=handler(root,"127.0.0.1:4321")
 for _,tc:=range []struct{path,method,host,rg string;code,length int;typ string}{
 {"/","GET","127.0.0.1:4321","",200,17,"text/html"},
 {gamePrefix+"index.html","HEAD","127.0.0.1:4321","",200,0,"text/html"},
 {gamePrefix+"audio/sample.mp3","GET","127.0.0.1:4321","bytes=0-63",206,64,"audio/mpeg"},
 {gamePrefix+"audio/sample.mp3","GET","127.0.0.1:4321","bytes=-10",206,10,"audio/mpeg"},
 {gamePrefix+"audio/sample.mp3","GET","127.0.0.1:4321","bytes=200-250",416,-1,""},
 {gamePrefix+"style.css","GET","127.0.0.1:4321","",200,6,"text/css"},
 {gamePrefix+"../other.html","GET","127.0.0.1:4321","",404,-1,""},
 {gamePrefix+"%2e%2e/other.html","GET","127.0.0.1:4321","",404,-1,""},
 {gamePrefix+"audio%5c..%5cindex.html","GET","127.0.0.1:4321","",404,-1,""},
 {gamePrefix+"test.txt","GET","127.0.0.1:4321","",404,-1,""},
 {gamePrefix+"audio/","GET","127.0.0.1:4321","",404,-1,""},
 {gamePrefix+"index.html","POST","127.0.0.1:4321","",405,-1,""},
 {gamePrefix+"index.html","GET","evil.example","",403,-1,""},
 }{t.Run(fmt.Sprintf("%s %s %s",tc.method,tc.path,tc.rg),func(t *testing.T){r:=httptest.NewRequest(tc.method,tc.path,nil);r.Host=tc.host;if tc.rg!=""{r.Header.Set("Range",tc.rg)};w:=httptest.NewRecorder();h.ServeHTTP(w,r);if w.Code!=tc.code{t.Fatalf("status %d expected %d",w.Code,tc.code)};if tc.length>=0&&w.Body.Len()!=tc.length{t.Fatalf("body %d expected %d",w.Body.Len(),tc.length)};if tc.typ!=""&&!strings.HasPrefix(w.Header().Get("Content-Type"),tc.typ){t.Fatal(w.Header())}})}
}
func TestSymlinkBoundary(t *testing.T){root:=fixture(t);game:=filepath.Join(root,filepath.FromSlash(strings.Trim(gamePrefix,"/")));other:=filepath.Join(game,"..","other.html");if err:=os.Symlink(other,filepath.Join(game,"linked.html"));err!=nil{t.Skip(err)};r:=httptest.NewRequest("GET",gamePrefix+"linked.html",nil);r.Host="127.0.0.1:4321";w:=httptest.NewRecorder();handler(root,r.Host).ServeHTTP(w,r);if w.Code!=404{t.Fatal(w.Code)}}
func TestVerifyHash(t *testing.T){root:=fixture(t);f:=filepath.Join(root,filepath.FromSlash(strings.TrimPrefix(gamePrefix+"index.html","/")));b,_:=os.ReadFile(f);sum:=fmt.Sprintf("%x",sha256.Sum256(b));if err:=verifyHash(f,sum);err!=nil{t.Fatal(err)};if verifyHash(f,gameHash)==nil{t.Fatal("wrong hash accepted")}}
func TestRealHTTP(t *testing.T){root:=fixture(t);var h http.Handler;ts:=httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter,r *http.Request){h.ServeHTTP(w,r)}));defer ts.Close();h=handler(root,strings.TrimPrefix(ts.URL,"http://"));req,_:=http.NewRequest("GET",ts.URL+gamePrefix+"audio/sample.mp3",nil);req.Header.Set("Range","bytes=0-63");resp,err:=http.DefaultClient.Do(req);if err!=nil{t.Fatal(err)};defer resp.Body.Close();b,err:=io.ReadAll(resp.Body);if err!=nil||resp.StatusCode!=206||len(b)!=64{t.Fatalf("real HTTP failed: %d %d %v",resp.StatusCode,len(b),err)}}
