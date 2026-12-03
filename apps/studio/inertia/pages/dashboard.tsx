import Page from '~/components/page'
import { Link } from '@adonisjs/inertia/react'
import { ArrowRight, FolderKanban } from 'lucide-react'
import AppLayout from '~/layouts/app'

export default function Dashboard() {
  return (
    <Page title="Dashboard" hideTitle>
      <div className="empty">
        <div className="empty__mark">
          <FolderKanban size={22} />
        </div>
        <h1>ItineriaPlan Studio</h1>
        <p>Gestiona proyectos de viaje, viajeros y propuestas de alojamiento desde aquí.</p>
        <Link route="projects.index" className="btn btn--primary">
          Ir a Proyectos <ArrowRight size={15} />
        </Link>
      </div>
    </Page>
  )
}

Dashboard.layout = [AppLayout]
