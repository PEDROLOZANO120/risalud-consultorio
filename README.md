# Risalud · Consultorio Odontológico

Página web estática (HTML + CSS + JS, sin instalación).

## Estructura

```
index.html      Página pública
panel.html      Panel privado de revisión de citas
config.js       Datos públicos de conexión a Supabase
assets/         Logo, fotos y video
supabase/       Esquema, RLS y personal autorizado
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

## Guardar y revisar solicitudes en Supabase

1. Crea un proyecto en [supabase.com](https://supabase.com).
2. Activa la confirmación obligatoria del correo en Authentication.
3. **SQL Editor** → pega el contenido de `supabase/schema.sql` → **Run**. Desde la consola privada, agrega a `private.clinic_staff` el correo autorizado en minúsculas y el nombre de la odontóloga.
4. **Project Settings → API**: copia *Project URL* y la clave *publishable*.
5. Pégalas en `config.js` y sube el cambio a GitHub.
6. La odontóloga entra por `panel.html`. La primera vez usa **Activar acceso por primera vez**, confirma su correo y después inicia sesión.
7. Las solicitudes también aparecen en **Table Editor → leads**.

La clave publishable es pública por diseño. Las políticas RLS permiten al público insertar solicitudes y reservan la lectura y actualización al correo profesional autorizado.
Nunca pongas la clave `service_role` en este repositorio.

## Datos del negocio (editar en `index.html`)

- WhatsApp: `593999686419`
- Horario: lunes a sábado, 9:00 a 17:00
- Dirección: Vía San Carlos, Quevedo, junto a la Vulcanizadora Luis David

El enlace del mapa busca el negocio vecino como referencia provisional. Cuando Risalud disponga de un enlace verificado, actualiza el enlace, su texto y la nota de referencia en la sección de ubicación de index.html.
