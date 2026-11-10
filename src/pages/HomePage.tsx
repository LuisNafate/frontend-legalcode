import type { AuthSession } from '../domain/auth'
import { Brand } from '../components/Brand'

interface HomePageProps {
  session: AuthSession
  onLogout: () => Promise<void>
}

export function HomePage({ session, onLogout }: HomePageProps) {
  const firstName = session.user.fullName.split(' ')[0]

  return (
    <div className="home-shell">
      <header className="home-header">
        <Brand />
        <button className="text-action" type="button" onClick={onLogout}>Cerrar sesión</button>
      </header>
      <main className="home-main">
        <section className="welcome-panel">
          <div>
            <p className="context-line">Cuenta de aprendizaje activa</p>
            <h1>Tu ruta comienza aquí, {firstName}.</h1>
            <p>El registro simulado quedó completo. Cuando el contrato HTTP sea aprobado, esta misma interfaz cambiará del adaptador mock al servicio de Django.</p>
            <p className="next-milestone">El catálogo y la primera ruta se conectarán en el hito 2.</p>
          </div>
          <img src="/brand/lex-transparent.png" alt="Lex sostiene su portapapeles" />
        </section>
        <section className="milestone-note" aria-labelledby="milestone-title">
          <h2 id="milestone-title">Hito 1 listo para integración</h2>
          <dl>
            <div><dt>Identidad pública</dt><dd>{session.user.publicId}</dd></div>
            <div><dt>Rol simulado</dt><dd>{session.user.role}</dd></div>
            <div><dt>Persistencia</dt><dd>Solo esta pestaña del navegador</dd></div>
          </dl>
        </section>
      </main>
    </div>
  )
}

