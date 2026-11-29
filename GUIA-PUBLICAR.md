# Guía para poner la app en internet (Supabase + Vercel)

**Qué es cada cosa:**
- **Supabase:** la base de datos compartida en internet. Guarda cotizaciones, clientes, fotos y planos, además de los usuarios y contraseñas.
- **Vercel:** publica la app con una dirección web para abrirla desde cualquier celular.
- **GitHub:** guarda el código. Vercel lo toma de ahí y, cada vez que se actualiza el código, la app se actualiza sola.

Los tres son gratis para empezar. Tiempo aproximado: 20 minutos.

---

## Parte 1 · Supabase (la base de datos)

1. Entra a **https://supabase.com** → **Start your project** → inicia sesión **con GitHub**.
2. **New project**:
   - *Name:* `rackers-cotizaciones`
   - *Database Password:* inventa una y **guárdala** (no la necesitarás a diario).
   - *Region:* **East US (North Virginia)** o **South America (São Paulo)**.
   - Pulsa **Create new project** y espera 1 o 2 minutos.
3. Crear las tablas:
   - En el menú izquierdo: **SQL Editor** → **New query**.
   - Abre el archivo `supabase/esquema.sql` de este proyecto, copia **todo** y pégalo.
   - Pulsa **Run**. Debe decir *Success. No rows returned*.
4. Crear tu usuario (el primero queda como **gerente**):
   - **Authentication** → **Users** → **Add user** → **Create new user**.
   - Escribe tu correo y una contraseña, y marca **Auto Confirm User**.
5. Copiar los dos datos de conexión:
   - **Project Settings** (engranaje) → **API** (o **Data API / API Keys**).
   - Copia el **Project URL** (algo como `https://abcd1234.supabase.co`).
   - Copia la clave **anon public** (un texto largo que empieza con `eyJ…`).
   - Pégalos en `js/config.js` o pásaselos a Claude. Esta clave es pública por diseño; lo que protege los datos son los permisos del paso 3. **Nunca compartas la clave «service_role».**

## Parte 2 · Vercel (publicar la app)

6. El código tiene que estar en GitHub (Claude puede crear el repositorio privado y subirlo).
7. Entra a **https://vercel.com** → **Sign Up** → **Continue with GitHub**.
8. **Add New… → Project** → busca `rackers-cotizaciones` → **Import**.
   - *Framework Preset:* **Other**. No hay que cambiar nada más (no tiene «build»).
   - **Deploy**. Al terminar te da la dirección, por ejemplo `https://rackers-cotizaciones.vercel.app`.
9. De vuelta en Supabase: **Authentication → URL Configuration → Site URL** → pega la dirección de Vercel y guarda. Sirve para que funcione «Olvidé mi contraseña».

## Parte 3 · Usarla

10. Abre la dirección de Vercel en el celular y entra con tu correo y contraseña.
11. **Agregar al equipo:** cada persona se crea igual que en el paso 4. Aparecerá en **Usuarios** como asesor; desde ahí, como gerente, le cambias el nombre y el rol (asesor, ingeniería y diseño, jefe de planta o gerente).
12. **Para probar con datos de ejemplo:** **Catálogos → Cargar cotizaciones de ejemplo**. Para empezar de verdad: **Borrar cotizaciones y empezar en limpio**.
13. **El enlace para el cliente** (el que se manda por WhatsApp) es la dirección de Vercel terminada en `/#/solicitar`, por ejemplo:
    `https://rackers-cotizaciones.vercel.app/#/solicitar`
    El cliente no necesita usuario y no puede ver ninguna otra información.
14. **En el celular:** en el navegador, menú → **Agregar a pantalla de inicio**, y queda como un ícono de app.

## Qué falta para la siguiente versión

- Correos reales (hoy los avisos se ven en la campana de la app y llegan en vivo a quien la tenga abierta).
- Cargar los datos reales de la empresa en **Catálogos**: racks, precios, pallets y montacargas.
- Ajustes según lo que digan al probarla.
