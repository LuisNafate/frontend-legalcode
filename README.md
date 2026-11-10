# Frontend

Aplicación React del hito 1. Incluye registro, acceso e inicio autenticado simulados mediante un adaptador local. No realiza peticiones HTTP: `src/adapters/httpAuthAdapter.ts` queda como frontera explícita hasta que exista un contrato aprobado.

## Arranque

```powershell
pnpm install
pnpm dev
```

Abrir `http://localhost:5173/#/registro`.

## Verificación

```powershell
pnpm test
pnpm build
```

## Vistas

- `/#/registro`: alta con mayoría de edad, Términos, aviso y finalidades necesarias separadas del consentimiento opcional.
- `/#/acceso`: ingreso con una cuenta creada durante la misma pestaña.
- `/#/inicio`: confirmación de sesión mock y UUID público.

El mock usa `sessionStorage`, normaliza el correo y guarda únicamente un resumen SHA-256 de la contraseña para la simulación. No representa seguridad de producción ni sustituye la autenticación de Django.

`prototype-html/` conserva las 19 vistas estáticas como referencia visual y para exportación a Figma. La fuente maestra de identidad permanece en `contexto/identidad/`.

