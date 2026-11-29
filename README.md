# Frontend

Aplicación React del hito 1. El registro usa la API real de Django (`src/adapters/httpAuthAdapter.ts`, según `docs/frontend-registration-contract.md` del backend). El acceso y el inicio autenticado siguen simulados con el adaptador local hasta que el contrato de sesión deje de ser borrador.

## Arranque

```powershell
pnpm install
pnpm dev
```

Requiere el backend en `http://127.0.0.1:8000`; en desarrollo, Vite redirige `/api` a Django (Django no habilita CORS). Para otro origen, define `VITE_API_BASE_URL`.

Abrir `http://localhost:5173/#/registro`.

## Verificación

```powershell
pnpm test
pnpm build
```

## Vistas

- `/#/registro`: alta con mayoría de edad, Términos, aviso y finalidades cargados desde `GET /api/v1/identity/registration-options/`. El envío usa `POST /api/v1/identity/registrations/` con `Idempotency-Key`; un reintento idéntico reutiliza la llave y cualquier cambio genera una nueva.
- `/#/verificacion-pendiente`: confirmación tras `201`. El alta no abre sesión ni envía todavía un correo real.
- `/#/acceso`: ingreso con una cuenta creada durante la misma pestaña.
- `/#/inicio`: confirmación de sesión mock y UUID público.

El mock usa `sessionStorage`, normaliza el correo y guarda únicamente un resumen SHA-256 de la contraseña para la simulación. No representa seguridad de producción ni sustituye la autenticación de Django.

`prototype-html/` conserva las 19 vistas estáticas como referencia visual y para exportación a Figma. La fuente maestra de identidad permanece en `contexto/identidad/`.

