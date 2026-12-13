package main
import("net";"os";"os/exec";"net/http";"path/filepath";"fmt")
func main(){
p,_:=os.Executable()
l,e:=net.Listen("tcp4","127.0.0.1:4178")
url:="http://127.0.0.1:4178/"
if e!=nil{l,e=net.Listen("tcp4","127.0.0.1:0");if e!=nil{panic(e)};url="http://"+l.Addr().String()+"/"}
fmt.Println(url)
exec.Command("xdg-open",url).Start()
http.Serve(l,http.FileServer(http.Dir(filepath.Join(filepath.Dir(p),"dist"))))
}
