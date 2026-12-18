#!/usr/bin/env python3
"""Compila la app (src/) en sus dos formatos de distribución.

Uso:  python3 build.py

Salidas
  docs/                                 Web app instalable (PWA) que publica GitHub Pages:
                                        index.html, manifest, service worker, iconos y diapositivas.
  docs/Preguntas_Sostenibilidad.html    Versión de un único archivo, descargable desde la web.
  dist/Preguntas_Sostenibilidad.html    La misma versión de un único archivo, para uso local
                                        (también se copia a la raíz del proyecto).

Solo usa la biblioteca estándar de Python.
"""
import base64, hashlib, json, re, shutil, time
from pathlib import Path

ROOT = Path(__file__).resolve().parent
SRC = ROOT / "src"
DOCS = ROOT / "docs"
SINGLE = "Preguntas_Sostenibilidad.html"
APP_URL = "https://davidgabsan.github.io/preguntas-sostenibilidad/"
NAME = "Preguntas test y de desarrollo de Sostenibilidad"
SHORT = "Sostenibilidad"
DESC = "Tests y preguntas de desarrollo de Sostenibilidad aplicada al sistema productivo (Temas 1–6), con corrección, estadísticas y temario."
THEME, BG = "#163d26", "#eef7ec"


def b64(path: Path, mime: str) -> str:
    return f"data:{mime};base64," + base64.b64encode(path.read_bytes()).decode("ascii")


def qr_js() -> str:
    qr = SRC / "pwa" / "qr.svg"
    if not qr.exists():
        return ""
    svg = re.sub(r"<\?xml.*?\?>\s*", "", qr.read_text(encoding="utf-8"))
    return "window.APP_QR=" + json.dumps(svg) + ";"


def page(pwa_head: str, with_assets: bool) -> str:
    """Devuelve el HTML con CSS y JS integrados. Con with_assets, también las imágenes en base64."""
    html = (SRC / "index.html").read_text(encoding="utf-8")
    html = re.sub(r"<!--BUILD:PWA-->.*?<!--/BUILD:PWA-->", lambda m: pwa_head, html, flags=re.S)
    css = (SRC / "css" / "styles.css").read_text(encoding="utf-8")
    html = re.sub(r"<!--BUILD:CSS-->.*?<!--/BUILD:CSS-->", lambda m: f"<style>\n{css}\n</style>", html, flags=re.S)

    parts = [qr_js(), "window.APP_VERSION=" + json.dumps(time.strftime("%d/%m/%Y %H:%M")) + ";"]
    if with_assets:
        slides = {p.stem: b64(p, "image/webp") for p in sorted((SRC / "assets" / "slides").glob("*.webp"))}
        imgs = {p.stem: b64(p, "image/png") for p in sorted((SRC / "assets" / "img").glob("*.png"))}
        parts.insert(0, "window.ASSETS=" + json.dumps({"slides": slides, "img": imgs}, separators=(",", ":")) + ";")

    scripts = re.findall(r'<script src="([^"]+)"></script>', re.search(r"<!--BUILD:JS-->(.*?)<!--/BUILD:JS-->", html, re.S).group(1))
    parts += [(SRC / s).read_text(encoding="utf-8") for s in scripts]
    js = "\n;\n".join(p.replace("</script", "<\\/script") for p in parts if p)
    return re.sub(r"<!--BUILD:JS-->.*?<!--/BUILD:JS-->", lambda m: f"<script>\n{js}\n</script>", html, flags=re.S)


PWA_HEAD = f"""<link rel="manifest" href="manifest.webmanifest">
<link rel="apple-touch-icon" href="icons/apple-touch-icon.png">
<link rel="icon" type="image/png" sizes="32x32" href="icons/favicon-32.png">
<meta name="mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">
<meta name="apple-mobile-web-app-title" content="{SHORT}">
<meta property="og:type" content="website">
<meta property="og:title" content="{NAME}">
<meta property="og:description" content="{DESC}">
<meta property="og:url" content="{APP_URL}">
<meta property="og:image" content="{APP_URL}icons/icon-512.png">
<script>
if("serviceWorker" in navigator&&/^https?:$/.test(location.protocol)){{
  var hadSW=!!navigator.serviceWorker.controller;
  addEventListener("load",function(){{navigator.serviceWorker.register("sw.js",{{updateViaCache:"none"}}).then(function(r){{r.update()}}).catch(function(){{}})}});
  /* Versión nueva instalada: recargar una vez para mostrarla */
  navigator.serviceWorker.addEventListener("controllerchange",function(){{if(hadSW&&!sessionStorage.getItem("swReloaded")){{sessionStorage.setItem("swReloaded","1");location.reload()}}}});
}}
</script>"""

SW = """/* Service worker: guarda la app en el dispositivo para que funcione sin internet. */
const CACHE = "sostenibilidad-__VERSION__";
const FILES = __FILES__;
self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
});
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener("fetch", e => {
  const req = e.request;
  if (req.method !== "GET" || new URL(req.url).origin !== location.origin) return;
  if (req.url.endsWith("__SINGLE__")) return;
  // Páginas: primero la red (para recibir actualizaciones); sin conexión, la copia guardada.
  if (req.mode === "navigate"){
    e.respondWith(fetch(req, {cache:"no-cache"}).then(res => {
      const copy = res.clone(); caches.open(CACHE).then(c => c.put("index.html", copy)); return res;
    }).catch(() => caches.match("index.html")));
    return;
  }
  // Resto (diapositivas, iconos…): primero la copia guardada.
  e.respondWith(caches.match(req, {ignoreSearch:true}).then(hit => hit || fetch(req).then(res => {
    if (res.ok){ const copy = res.clone(); caches.open(CACHE).then(c => c.put(req, copy)); }
    return res;
  })));
});
"""


def build_web():
    if DOCS.exists():
        shutil.rmtree(DOCS)
    DOCS.mkdir()
    (DOCS / "index.html").write_text(page(PWA_HEAD, with_assets=False), encoding="utf-8")
    shutil.copytree(SRC / "assets", DOCS / "assets")
    shutil.copytree(SRC / "pwa" / "icons", DOCS / "icons")
    shutil.copy(SRC / "pwa" / "qr.png", DOCS / "qr.png")
    (DOCS / ".nojekyll").write_text("")
    manifest = {
        "name": NAME, "short_name": SHORT, "description": DESC, "lang": "es", "dir": "ltr",
        "id": "./", "start_url": "./", "scope": "./", "display": "standalone",
        "background_color": BG, "theme_color": THEME, "categories": ["education"],
        "icons": [
            {"src": "icons/icon-192.png", "sizes": "192x192", "type": "image/png"},
            {"src": "icons/icon-512.png", "sizes": "512x512", "type": "image/png"},
            {"src": "icons/icon-maskable-512.png", "sizes": "512x512", "type": "image/png", "purpose": "maskable"},
        ],
    }
    (DOCS / "manifest.webmanifest").write_text(json.dumps(manifest, ensure_ascii=False, indent=2), encoding="utf-8")

    # Archivos que se guardan en el dispositivo para usar la app sin conexión.
    extra = sorted(p.relative_to(DOCS).as_posix() for p in DOCS.rglob("*") if p.is_file() and p.parent != DOCS)
    files = ["./", "index.html", "manifest.webmanifest"] + extra
    h = hashlib.sha256()
    for f in files[1:]:
        h.update((DOCS / f).read_bytes())
    sw = SW.replace("__VERSION__", h.hexdigest()[:10]).replace("__FILES__", json.dumps(files)).replace("__SINGLE__", SINGLE)
    (DOCS / "sw.js").write_text(sw, encoding="utf-8")
    return len(files)


def build_single():
    out = ROOT / "dist" / SINGLE
    out.parent.mkdir(exist_ok=True)
    out.write_text(page("", with_assets=True), encoding="utf-8")
    shutil.copy(out, DOCS / SINGLE)
    shutil.copy(out, ROOT / SINGLE)
    return out.stat().st_size / 1024 / 1024


def main():
    n = build_web()
    mb = build_single()
    web = sum(p.stat().st_size for p in DOCS.rglob("*") if p.is_file() and p.name != SINGLE) / 1024 / 1024
    print(f"OK  docs/  web app instalable: {web:.1f} MB, {n} recursos guardados para usar sin conexión")
    print(f"OK  {SINGLE}  archivo único: {mb:.1f} MB")


if __name__ == "__main__":
    main()
