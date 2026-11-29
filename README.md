# Frontend

Aplicación React del hito 1. Incluye registro, acceso e inicio autenticado simulados mediante un adaptador local. La UI obtiene Términos, Aviso de privacidad y finalidades desde `RegistrationAdapter`.

`src/adapters/httpAuthAdapter.ts` conecta el registro, la verificación y la sesión
al backend. Cada reintento del mismo registro conserva su `Idempotency-Key`.

## Arranque

```powershell
pnpm install
pnpm dev
```

Abrir `http://localhost:5173/#/registro`.

Con Django escuchando en `127.0.0.1:8000`, inicia la conexión HTTP con:

```powershell
$env:VITE_LEGALCODE_IDENTITY = 'http'
pnpm dev
```

En este modo, el registro y la sesión usan PostgreSQL. Vite reenvía `/api`
al backend. El catálogo, la ruta, el glosario, los ejercicios y la maestría
consumen publicaciones vigentes. Al aprobar maestría, la pantalla de constancia
solicita el PDF de la versión acreditada y ofrece descargarlo.
El auditor conserva dictámenes por proyecto. Privacidad permite registrar
solicitudes y consultar su estado y vencimiento.
El panel de administración permite consultar cuentas y desactivar cuentas activas de usuarios.
También permite preparar reactivos con vista previa e importar un lote CSV o
JSON para publicar una versión del curso. Las solicitudes de privacidad se
atienden desde la cola administrativa de Privacidad.

En modo HTTP, el perfil muestra niveles, estrellas, maestrías y logros.
Lex ofrece recorridos guiados en inicio, actividades, glosario y auditor.
El botón de Google usa el flujo de identidad de Django.

## Verificación

```powershell
pnpm test
pnpm build
```

## Vistas

- `/#/registro`: carga legal, alta, errores reintentables y confirmación por correo.
- `/#/acceso`: ingreso con una cuenta creada durante la misma pestaña.
- `/#/inicio`: confirmación de sesión mock y UUID público.

El mock usa `sessionStorage`, normaliza el correo y guarda únicamente un resumen SHA-256 de la contraseña para la simulación. No representa seguridad de producción ni sustituye la autenticación de Django.

`prototype-html/` conserva las 19 vistas estáticas como referencia visual y para exportación a Figma. La fuente maestra de identidad permanece en `contexto/identidad/`.
