import { AgentProvider } from './agent/AgentContext'
import AgentDock from './components/AgentDock'
import AiPage from './components/AiPage'
import ProjectPage from './components/ProjectPage'
import Shows from './components/Shows'
import WorkIndex from './components/WorkIndex'
import Zine from './components/zine/Zine'
import { customerProjects } from './data/projects'

/** Tiny path router: every page is pre-rendered at build time (see scripts/prerender.mjs). */
function App({ path }: { path: string }) {
  let page = <Zine />
  const m = path.match(/^\/work\/([^/]+)$/)
  if (path === '/work') page = <WorkIndex />
  else if (path === '/ai') page = <AiPage />
  else if (path === '/shows') page = <Shows />
  else if (m && customerProjects.some((p) => p.slug === m[1])) page = <ProjectPage slug={m[1]} />
  return (
    <AgentProvider>
      {page}
      <AgentDock />
    </AgentProvider>
  )
}

export default App
