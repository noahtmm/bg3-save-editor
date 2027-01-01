<div align="center">

<img src="../logo.svg" alt="BG3 Save Editor" width="130">

# BG3 Save Editor

**Abre una partida de Baldur's Gate 3, cambia lo que quieras y conserva la original.**

<sub>[English](../../README.md) · **Español** · [Français](README-fr.md) · [Deutsch](README-de.md) · [Italiano](README-it.md) · [日本語](README-ja.md) · [한국어](README-ko.md) · [简体中文](README-zh-Hans.md) · [繁體中文](README-zh-Hant.md)</sub>

<img src="../screenshots/character-es.jpg" alt="La página de características de un paladín de nivel 11" width="1000">

Más capturas en el [README en inglés](../../README.md#a-look-inside).

</div>

Un editor local de partidas guardadas para Baldur's Gate 3 en Windows. Abre tus partidas, muestra lo que contienen y escribe los cambios en una partida nueva.

> [!NOTE]
> **Probado en el juego.** Baldur's Gate 3 carga partidas con el nombre y el aspecto cambiados, objetos añadidos, objetos eliminados y personajes movidos. Además, cada archivo editado se vuelve a leer y se comprueba antes de conservarlo. Los mods y las actualizaciones del juego aún pueden dar sorpresas: conserva tus partidas originales y prueba con una partida normal antes que con una del Modo Honor.

## Qué necesitas

- Windows
- Baldur's Gate 3 de Steam o GOG. Si la aplicación no encuentra el juego, elige su carpeta en Ajustes

No hay que instalar nada más. La aplicación se abre en su propia ventana en Edge o Chrome, o en una pestaña de tu navegador habitual si no tienes ninguno de los dos. Lee los nombres, iconos y fuentes de tu propia copia del juego, así que aquí no se incluye ningún archivo del juego.

## Cómo empezar

1. Descarga [BG3-Save-Editor.zip](https://github.com/noahtmm/bg3-save-editor/releases/latest/download/BG3-Save-Editor.zip) y descomprímelo. Node.js viene incluido.
2. Cierra Baldur's Gate 3.
3. Haz doble clic en `start.cmd`.

O instálala con un comando en PowerShell. Crea accesos directos en el escritorio y en el menú Inicio, y si lo ejecutas de nuevo, la actualiza:

```powershell
irm https://raw.githubusercontent.com/noahtmm/bg3-save-editor/main/install.ps1 | iex
```

También puedes [descargar el código fuente](https://github.com/noahtmm/bg3-save-editor/archive/refs/heads/main.zip) y abrir `start.cmd`. En ese caso necesitas [Node.js](https://nodejs.org) 22.15 o posterior.

El primer inicio tarda unos segundos más, porque la aplicación lee los nombres de los archivos del juego.

## Qué puedes cambiar

| Área | Editable |
|---|---|
| Personaje | Puntos de golpe, experiencia, puntuaciones de característica, recursos y algunas habilidades, dotes, conjuros y pasivas |
| Personajes personalizados | Nombre, colores, pelo, cabeza, barba, tatuaje, maquillaje, cicatriz y voz |
| Posición | Coordenadas, o mover a un punto de ruta o a un compañero de la misma región |
| Inventario | Añadir la mayoría de los objetos, eliminar algunos, cambiar cantidades e intercambiar objetos equipados y guardados |
| Conjuntos y aspectos | Guardar una lista de objetos o un aspecto y usarlo en cualquier partida |
| Acciones rápidas | Descanso para todos, la misma experiencia para el grupo, desbloquear todos los puntos de ruta |
| Mundo | Ver los mapas de las regiones, desbloquear puntos de ruta, revelar lugares, marcas de la historia, días transcurridos, aprobación de los compañeros y entradas del diario |
| Logro de Táctico | Hacer que la partida cuente como Táctico desde el principio. La dificultad se cambia en el propio juego. Aún sin confirmar en el juego |
| Modos de dificultad | Recorre los cinco modos con las imágenes y reglas del propio juego y mira en cuál está la partida. Solo lectura |

La raza, la clase, la subclase y la región solo se muestran. El juego las guarda en muchos sitios que deben coincidir, y aún no se sabe cómo cambiarlos todos de forma segura.

Un objeto solo se puede eliminar si nada más en la partida hace referencia a él. Los contenedores, las llaves, los objetos de la historia y los que la historia o una región recuerdan deben quedarse, y la aplicación explica por qué.

Las marcas de la historia no ejecutan los scripts que normalmente las siguen, así que cambiar una puede dejar una misión en un estado que el juego nunca crea.

## Cómo orientarte

- `Ctrl+K` busca personajes, objetos, misiones, puntos de ruta y pantallas en la partida abierta.
- `Ctrl+clic` selecciona varios objetos de la bolsa para eliminarlos o copiar sus ID.
- Marca un objeto con una estrella para tenerlo en **Objetos y búsqueda**, junto a los últimos que añadiste.
- Pulsa `?` para ver todos los atajos y los ajustes.

## Tus partidas

- Una partida normal nunca se sobrescribe. Tus cambios se guardan como una partida nueva.
- El Modo Honor tiene una sola ranura, así que esa partida se reemplaza. Antes se hace una copia de seguridad.
- Una copia de seguridad se restaura por completo o no se restaura, y antes se hace una copia de la partida actual.
- Las copias de seguridad, exportaciones, conjuntos, aspectos, ajustes y la caché de nombres están en `Documents\BG3 Save Editor`.
- La aplicación solo escucha en tu propio ordenador (127.0.0.1) y no envía nada a internet.

## Idiomas

La aplicación está disponible en español, inglés, francés, alemán, italiano, japonés, coreano y chino simplificado y tradicional. Empieza en el idioma de Windows y puedes cambiarlo en Ajustes. Los nombres de objetos, conjuros y misiones vienen de tu juego: aparecen en español si el juego está instalado en ese idioma y, si no, en inglés. Ningún hablante nativo ha revisado todavía las traducciones, así que [las correcciones son bienvenidas](../../CONTRIBUTING.md#translations).

## Pruebas

Las pruebas necesitan una partida real y solo escriben en archivos temporales:

```powershell
$env:BG3_SAVE = "C:\path\to\save.lsv"
npm test
```

## Aviso legal

Este es un proyecto de fans no oficial. No está afiliado a Larian Studios ni a Wizards of the Coast, ni cuenta con su respaldo. Baldur's Gate 3 y su contenido pertenecen a sus propietarios.

El código se publica con la [licencia MIT](../../LICENSE), que no cubre el arte del juego en las capturas.
