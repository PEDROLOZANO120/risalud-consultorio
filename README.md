# Risalud · Consultorio Odontológico

Página web estática (HTML + CSS + JS, sin instalación).

## Estructura

```
index.html      Página completa
config.js       Datos públicos de Supabase (vacío = no guarda solicitudes)
assets/         Logo, fotos y video
supabase/       Script SQL de la tabla de solicitudes
.nojekyll       Evita que GitHub Pages procese el sitio
```

## Publicar en GitHub Pages

1. Sube este repositorio a GitHub (público).
2. En el repositorio: **Settings → Pages → Build and deployment**.
3. En *Source* elige **Deploy from a branch**, rama **main**, carpeta **/ (root)**, y guarda.
4. En 1 o 2 minutos la página queda en `https://TU-USUARIO.github.io/NOMBRE-DEL-REPO/`.

Cada vez que subas cambios a `main`, la página se actualiza sola.

## Solicitar o cambiar una cita

El formulario y el botón de WhatsApp directo funcionan con el sitio estático. Con la configuración vacía, el formulario prepara un mensaje que el paciente debe enviar en WhatsApp. Para cambios, incluye la fecha de la cita existente. El consultorio confirma el horario personalmente.

Para recibir el formulario sin que el paciente tenga que enviar un mensaje, activa Supabase como se indica a continuación. En ese modo, se solicita el número de contacto y solo se muestra la confirmación de recepción tras un guardado satisfactorio. Los cambios de cita se registran como solicitudes para revisión del consultorio.

## Guardar solicitudes de cita en Supabase

1. Crea un proyecto en [supabase.com](https://supabase.com).
2. **SQL Editor** → pega el contenido de `supabase/schema.sql` → **Run**.
3. **Project Settings → API**: copia *Project URL* y la clave *anon / publishable*.
4. Pégalas en `config.js` y sube el cambio a GitHub.
5. Las solicitudes aparecen en **Table Editor → leads**.

La clave `anon` es pública por diseño. La seguridad está en la tabla: solo permite insertar, no leer.
Nunca pongas la clave `service_role` en este repositorio.

## Datos del negocio (editar en `index.html`)

- WhatsApp: `593999686419`
- Horario: lunes a sábado, 9:00 a 17:00
- Dirección: Vía San Carlos, Quevedo, junto a la Vulcanizadora Luis David

El enlace del mapa busca el negocio vecino como referencia provisional. Cuando Risalud disponga de un enlace verificado, actualiza el enlace, su texto y la nota de referencia en la sección de ubicación de index.html.
