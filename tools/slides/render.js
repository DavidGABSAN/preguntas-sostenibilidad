/* Genera las imágenes de las diapositivas propias (src/assets/slides/uf{n}_{NN}.webp)
   a partir de src/slides/diapositivas.js y la plantilla tools/slides/plantilla.html.

   Uso:   cd tools/slides && npm install && node render.js
   Requiere Google Chrome instalado (ruta en CHROME o la de macOS por defecto). */
const fs = require("fs"), path = require("path"), puppeteer = require("puppeteer-core");
const ROOT = path.resolve(__dirname, "../..");
const OUT = path.join(ROOT, "src/assets/slides");
const CHROME = process.env.CHROME || "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";

(async () => {
  const code = fs.readFileSync(path.join(ROOT, "src/slides/diapositivas.js"), "utf8");
  const win = {}; new Function("window", code)(win);
  fs.mkdirSync(OUT, {recursive: true});
  for (const f of fs.readdirSync(OUT)) if (f.endsWith(".webp")) fs.unlinkSync(path.join(OUT, f));
  const b = await puppeteer.launch({executablePath: CHROME, headless: "new", args: ["--allow-file-access-from-files"]});
  const p = await b.newPage();
  await p.setViewport({width: 1280, height: 720, deviceScaleFactor: 1.25});
  const tpl = "file://" + path.join(__dirname, "plantilla.html");
  let n = 0;
  for (const uf of Object.keys(win.DIAPOS)){
    for (let k = 1; k <= win.DIAPOS[uf].length; k++){
      await p.goto(`${tpl}?uf=${uf}&n=${k}`, {waitUntil: "load"});
      await p.waitForFunction("window.READY === true");
      const fit = await p.evaluate("window.FITS === false ? window.FS : null");
      if (fit !== null) console.warn(`⚠ UF${uf} diapositiva ${k}: el contenido no cabe ni reducido`);
      const file = path.join(OUT, `uf${uf}_${String(k).padStart(2, "0")}.webp`);
      await p.screenshot({path: file, type: "webp", quality: 82});
      n++;
    }
  }
  await b.close();
  console.log(`OK  ${n} diapositivas en src/assets/slides/`);
})();
