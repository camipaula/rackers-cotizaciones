# Rackers · Sistema de cotizaciones (proceso ideal TO-BE)

Aplicación web del proceso ideal de cotización de racks estándar: los 7 procesos, del formulario del cliente a la propuesta en PDF, atados a un código único (CLI / COT).

## Direcciones

- App: https://rackers-cotizaciones.vercel.app
- Formulario del cliente (para WhatsApp): https://rackers-cotizaciones.vercel.app/#/solicitar
- Código: https://github.com/camipaula/rackers-cotizaciones (privado). Cada cambio subido a `main` se publica solo en Vercel.

## Dos modos

- **Demostración** (`js/config.js` vacío): todo queda en el navegador y el rol se elige con «Ver como».
- **Nube** (`js/config.js` con los datos de Supabase): datos compartidos, inicio de sesión, archivos en la nube y cambios en vivo. Para publicarla en internet, sigue [GUIA-PUBLICAR.md](GUIA-PUBLICAR.md).

## Cómo abrirla

- **Opción 1:** doble clic en `index.html` (Chrome o Edge).
- **Opción 2:** con servidor local, en PowerShell dentro de esta carpeta:
  ```powershell
  powershell -ExecutionPolicy Bypass -File servidor.ps1
  ```
  y abre http://localhost:8080

No necesita instalar nada. Los datos se guardan en el navegador (localStorage y, para los archivos, IndexedDB).

## Cómo probarla

Arriba a la derecha, **«Ver como»** cambia de rol: Cliente, Asesor (Belén Duque), Ingeniería y diseño (Kleber Huaraca), Jefe de planta, Gerente. La campana muestra los avisos que en producción irían por correo y Teams.

Recorrido completo:
1. **Cliente:** llena el formulario → se crea `COT-0042` (y `CLI-…`, o se reutiliza si el RUC ya existe). Si el ambiente no es temperatura ambiente, se activa la alerta del fosfato.
2. **Asesor:** «Tomar solicitud» → agenda la visita (no deja cruces de menos de 2 horas) → «En proceso» (registra la fecha de levantamiento) → llena la hoja por prioridad → «Conforme» (cliente) → «HOJA REALIZADA» (no deja avanzar con campos vacíos).
3. **Asesor:** revisa y termina la lista de un módulo (Proceso 3).
4. **Diseño:** adjunta el plano y la cantidad de módulos → el comité recibe la solicitud solo.
5. **Jefe de planta, luego gerente:** eligen entrega e instalación (5 a 25 días) y aprueban. Ya no hay devolución.
6. **Diseño:** lista final (módulo × cantidad + accesorios, con ajustes) y propuesta en paralelo. «Enviar al cliente» solo se activa con la lista final terminada. Versiones V1, V2… con el mismo código.
7. **Gerente:** «Control de cotizaciones» (KPIs, días por proceso, movimientos) y «Recordatorios» (recordar desde el día 3, escalar desde el día 4).

«Catálogos» permite exportar/importar todos los datos en JSON y restablecer la demostración.

## Datos ilustrativos que hay que reemplazar

Se cargan en **Catálogos** (o en `js/catalogo.js`):

| Qué | Dónde |
|---|---|
| Catálogo de módulos estándar (largo, alto, fondo, perfil, viga, capacidad por nivel) | Módulos estándar |
| Precios de cada componente (base del Excel actual) | Componentes y precios |
| Montacargas estándar (giro, pasillo, operación, A/B/C) | Montacargas estándar |
| Medidas de pallet y caja para las listas | Listas desplegables |
| Accesorios y precios; colores de catálogo | Accesorios / Listas |
| Servicios adicionales (fosfato, transporte) | Servicios adicionales |
| Textos de pago y garantía, IVA | Parámetros de la propuesta |

Las reglas para proponer el módulo (`js/reglas.js` → `evaluarModulos`) también son provisionales: 2 pallets por nivel, frente ≥ 2 × longitud + 300 mm, fondo ±, altura libre − 200 mm y hueco ≥ altura de la carga + 150 mm. Se ajustan cuando la empresa entregue sus criterios.

## Estructura

```
index.html            página única
css/app.css           estilos (paleta Rackers)
js/catalogo.js        catálogos iniciales (ilustrativos)
js/reglas.js          estados, módulo estándar, listas, propuesta, plazos
js/datos.js           base local, códigos CLI/COT, notificaciones, archivos, demo
js/app.js             rutas, menú por rol, eventos
js/vistas/*.js        pantallas de cada proceso
servidor.ps1          servidor local opcional
```

## Límites del prototipo

- Sin inicio de sesión: el rol se elige en «Ver como».
- Los datos viven en un solo navegador; no se comparten entre equipos.
- Correo y Teams se simulan con la campana de avisos.
- El PDF se genera con «Imprimir → Guardar como PDF».

Para usarla en la empresa con varios usuarios, el siguiente paso es una base central con inicio de sesión (o migrar a Power Apps + Dataverse siguiendo este mismo diseño).
