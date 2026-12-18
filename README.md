<div align="center">

<img src="docs/icons/icon-192.png" width="96" alt="Icono de la app">

# Preguntas test y de desarrollo de Sostenibilidad

App de estudio para **Sostenibilidad aplicada al sistema productivo**, módulo del Grado Superior de Formación Profesional de **Técnico Superior en Desarrollo de Aplicaciones Web (DAW)** (Temas 1–6): tests con corrección, preguntas de desarrollo, contenidos de examen, temario con diapositivas y estadísticas.

### 👉 [**Abrir la app**](https://davidgabsan.github.io/preguntas-sostenibilidad/) 👈

<img src="docs/qr.png" width="180" alt="Código QR de la app">

*Escanea el código con la cámara del móvil.*

</div>

---

## 🎬 Vídeos

| Vídeo | Qué explica | Duración |
|---|---|---|
| [**▶️ Tutorial de la app**](https://github.com/DavidGABSAN/preguntas-sostenibilidad/releases/download/v2.0/Tutorial_app_Sostenibilidad.mp4) | Para qué sirve y cómo usarla: tests, resultados, contenidos de examen, desarrollo, diapositivas y dashboard. | 1:25 |
| [**▶️ Cómo instalarla**](https://github.com/DavidGABSAN/preguntas-sostenibilidad/releases/download/v2.0/Instalar_app_Sostenibilidad.mp4) | Pasos para instalarla en iPhone y en Android. | 0:31 |

Están en formato vertical, pensados para verlos en el móvil. La música de fondo es original, creada para estos vídeos.

---

## 📲 Instalarla en el móvil

Es gratis, no necesita App Store ni Google Play, y **funciona sin internet** después de abrirla una vez.

| iPhone / iPad | Android |
|---|---|
| 1. Abre el enlace en **Safari**. | 1. Abre el enlace en **Chrome**. |
| 2. Pulsa **Compartir** ⬆︎. | 2. Pulsa el menú **⋮**. |
| 3. Elige **«Añadir a pantalla de inicio»**. | 3. Elige **«Instalar aplicación»**. |
| 4. Pulsa **«Añadir»**. | 4. Confirma con **«Instalar»**. |

Aparece un icono 🌿 en la pantalla de inicio y la app se abre a pantalla completa. Dentro de la app, el botón **«📲 Instalar en el móvil»** muestra estos mismos pasos.

En el **ordenador** basta con abrir el enlace. Chrome y Edge también permiten instalarla con el icono de la barra de direcciones.

### ⬇️ Versión de un solo archivo

Si prefieres un archivo para abrirlo con doble clic en el ordenador, sin internet: [**descargar Preguntas_Sostenibilidad.html**](https://davidgabsan.github.io/preguntas-sostenibilidad/Preguntas_Sostenibilidad.html). Pulsa con el botón derecho y elige «Guardar enlace como…». En iPhone no funciona como archivo: usa la app.

---

## 📚 Qué incluye

- **⭐ Contenidos de examen propuestos por la profesora**: repaso teórico de cada contenido, tests exclusivos (incluido un simulacro de 30 preguntas) y preguntas de desarrollo relacionadas. En toda la app aparecen marcados con «⭐ Pregunta de examen».
- **60 preguntas tipo test del temario** (Temas 1–6) sobre los conceptos clave de cada unidad.
- **123 preguntas tipo test generadas por IA** siguiendo el temario, en un apartado aparte.
- **57 preguntas de desarrollo** con corrección orientativa por conceptos clave, rellenar huecos y fases en orden, y autoevaluación.
- **Temario**: 60 diapositivas de resumen propias, de 8 a 12 por tema, centradas en los contenidos de examen y con un recuadro «Para el examen» en cada una.
- **Dashboard**: evolución de la nota, resultados por tema, preguntas más falladas y recomendaciones de estudio.

## 🎓 Estructura del examen

30 preguntas tipo test (9 pts) · cada fallo resta 0,08 · 2 preguntas de desarrollo (0,5 cada una).

En la app, cada correcta suma **+1**, cada incorrecta resta **−0,25** y las preguntas en blanco no cuentan. Es la misma proporción que en el examen. En los tests de 30 preguntas también se muestra la nota con el baremo real del examen (sobre 9).

## 🔒 Tus datos

Los resultados se guardan **solo en tu dispositivo**, en el almacenamiento del navegador o de la app. No se envía nada a ningún servidor. Desde el dashboard puedes exportar, importar o borrar tus estadísticas, por ejemplo para pasarlas del navegador a la app instalada.

---

## 🛠️ Para desarrolladores

```
├── src/                      Código fuente
│   ├── index.html            Estructura de la página
│   ├── css/styles.css        Estilos
│   ├── js/app.js             Lógica de la app (vistas, tests, corrección, dashboard)
│   ├── js/charts.js          Gráficas SVG
│   ├── data/                 Preguntas, desarrollo, temario y contenidos de examen
│   ├── slides/               Texto de las diapositivas de resumen (diapositivas.js)
│   ├── assets/               Diapositivas generadas (WebP) e imágenes de las preguntas
│   └── pwa/                  Iconos de la app y código QR
├── tools/slides/             Plantilla y script que convierten las diapositivas en imágenes
├── docs/                     Web publicada en GitHub Pages (generada, no editar)
└── build.py                  Compila src/ en docs/ y en la versión de un solo archivo
```

Para recompilar después de cambiar algo en `src/`:

```bash
python3 build.py
```

Solo necesita Python 3 y no usa dependencias externas.

Si cambias el texto de las diapositivas (`src/slides/diapositivas.js`), vuelve a generar sus imágenes antes de compilar. Necesita Node.js y Google Chrome:

```bash
cd tools/slides && npm install && node render.js
``` Al subir los cambios a `main`, GitHub Pages actualiza la web y la app instalada se actualiza sola la próxima vez que se abra con internet.

Archivos de datos:
- `src/data/preguntas_temario.js`: preguntas tipo test del temario.
- `src/data/preguntas_ia.js`: preguntas generadas por IA.
- `src/data/desarrollo.js`: preguntas de desarrollo.
- `src/data/examen.js`: contenidos de examen, con su teoría, diapositivas y preguntas relacionadas.
- `src/data/temario.js`: temas, apartados y conceptos clave.

---

<sub>Proyecto de estudio sin ánimo de lucro, hecho por y para estudiantes. Las diapositivas son resúmenes propios elaborados a partir del temario; no sustituyen al material oficial de la asignatura. Todas las preguntas, respuestas modelo y explicaciones están redactadas para esta app; no reproducen el material docente de la asignatura.</sub>
