# LegalCode · Frontend

[![React](https://img.shields.io/badge/React-interfaz-087EA4?logo=react&logoColor=white)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-tipado-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Vite](https://img.shields.io/badge/Vite-compilaci%C3%B3n-646CFF?logo=vite&logoColor=white)](https://vite.dev/)
[![Licencia MIT](https://img.shields.io/badge/licencia-MIT-087744)](LICENSE)

Interfaz web de LegalCode, una plataforma educativa sobre derecho digital y ética profesional aplicada al desarrollo de software. Lex guía al usuario por los cursos, las actividades y el auditor normativo.

## Estado del proyecto

| Área | Funcionalidad | Evidencia |
| --- | --- | --- |
| Portada | Presentación de LegalCode y acceso al registro | [LandingPage](src/pages/LandingPage.tsx) |
| Identidad | Registro, acceso, verificación por correo e inicio con Google en modo HTTP | [Adaptador de identidad](src/adapters/httpAuthAdapter.ts) |
| Aprendizaje | Catálogo, rutas de curso, glosario, ejercicios, maestría y constancias | [Adaptador de aprendizaje](src/adapters/httpLearningAdapter.ts) |
| Perfil, auditoría y privacidad | Progreso y logros, historial de dictámenes y seguimiento de solicitudes en modo HTTP | [Vistas](src/pages/) |
| Administración | Gestión de cuentas, publicación de reactivos y atención de solicitudes de privacidad | [Contenido](src/pages/AdminContentPage.tsx) y [cuentas](src/pages/AdminAccountsPage.tsx) |

## Arquitectura

```mermaid
flowchart LR
    navegador["Navegador"] --> app["React · src/App.tsx"]
    app --> demo["Adaptadores de demostración"]
    demo --> session["sessionStorage"]
    app --> http["Adaptadores HTTP"]
    http -->|"/api"| backend["Backend Django"]
```

El modo de demostración usa datos simulados y guarda la sesión en la pestaña. El modo HTTP consulta las publicaciones vigentes, solicita las constancias al backend y conserva la clave de idempotencia al reintentar un registro.

## Instalación local

Instala Node.js y pnpm. Desde la raíz del repositorio ejecuta:

```powershell
pnpm install --frozen-lockfile
pnpm dev
```

Abre [la portada local](http://localhost:5173/). El modo de demostración incluye [registro](http://localhost:5173/#/registro) y [acceso](http://localhost:5173/#/acceso).

### Conexión con el backend

Con Django en ejecución en el puerto 8000, inicia Vite desde la misma terminal:

```powershell
$env:VITE_LEGALCODE_IDENTITY = 'http'
pnpm dev
```

El [proxy de Vite](vite.config.ts) reenvía las solicitudes de `/api` al backend local.

## Verificación

```powershell
pnpm test
pnpm build
```

Vitest ejecuta las pruebas de componentes y adaptadores. El build verifica los tipos de TypeScript y genera los archivos para publicación en `dist/`.

## Repositorios relacionados

- [Backend de LegalCode](https://github.com/LuisNafate/backend-legalcode)
- [Base de datos de LegalCode](https://github.com/LuisNafate/BD-legalcode)

## Licencia

El código original de LegalCode se distribuye bajo la [licencia MIT](LICENSE). La marca y los recursos de terceros conservan sus derechos y condiciones de uso.
