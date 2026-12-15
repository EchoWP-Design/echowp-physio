// EchoPhysio für Windows: startet die Web-App aus der EXE in einem eigenen Fenster.
// Die App-Dateien sind in die EXE eingebettet. Ein lokaler Server (nur 127.0.0.1) liefert sie aus,
// Microsoft Edge zeigt sie im App-Modus (ohne Adressleiste). Fortschritt bleibt in einem eigenen
// Edge-Profil unter %LOCALAPPDATA%\EchoPhysio erhalten. Fenster schließen beendet das Programm.
package main

import (
	"embed"
	"io/fs"
	"net"
	"net/http"
	"os"
	"os/exec"
	"path/filepath"
	"time"
)

//go:embed web
var webFS embed.FS

// Fester Port, damit der Browser-Speicher (localStorage) zwischen Starts erhalten bleibt.
const addr = "127.0.0.1:47815"

func edgePath() string {
	for _, env := range []string{"ProgramFiles(x86)", "ProgramFiles", "LOCALAPPDATA"} {
		p := filepath.Join(os.Getenv(env), "Microsoft", "Edge", "Application", "msedge.exe")
		if _, err := os.Stat(p); err == nil {
			return p
		}
	}
	return ""
}

func main() {
	url := "http://" + addr + "/"
	ln, err := net.Listen("tcp", addr)
	if err == nil {
		sub, _ := fs.Sub(webFS, "web")
		go http.Serve(ln, http.FileServer(http.FS(sub)))
	} // sonst läuft EchoPhysio schon: nur ein weiteres Fenster öffnen

	profil := filepath.Join(os.Getenv("LOCALAPPDATA"), "EchoPhysio", "Edge")
	if edge := edgePath(); edge != "" {
		cmd := exec.Command(edge, "--app="+url, "--user-data-dir="+profil, "--no-first-run", "--window-size=1280,860")
		if cmd.Start() == nil {
			cmd.Wait()
			if ln != nil {
				// Edge kann beim Start an einen schon laufenden Prozess übergeben: dann warten, bis das Profil frei ist.
				lock := filepath.Join(profil, "lockfile")
				for {
					time.Sleep(3 * time.Second)
					if f, err := os.OpenFile(lock, os.O_RDWR, 0); err == nil {
						f.Close()
						if err := os.Remove(lock); err == nil || os.IsNotExist(err) {
							return
						}
					} else if os.IsNotExist(err) {
						return
					}
				}
			}
			return
		}
	}
	// Kein Edge: Standardbrowser öffnen und 8 Stunden bereitstehen
	exec.Command("rundll32", "url.dll,FileProtocolHandler", url).Start()
	if ln != nil {
		time.Sleep(8 * time.Hour)
	}
}
