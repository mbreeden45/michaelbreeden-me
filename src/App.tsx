import Nav from './components/Nav'
import Hero from './components/Hero'
import Work from './components/Work'
import Help from './components/Help'
import Experience from './components/Experience'
import BeyondWork from './components/BeyondWork'
import Credentials from './components/Credentials'
import Skills from './components/Skills'
import AiPage from './components/AiPage'
import { AgentProvider } from './agent/AgentContext'
import AgentDock from './components/AgentDock'
import AskMichael from './components/AskMichael'
import Footer from './components/Footer'
import WorkIndex from './components/WorkIndex'
import ProjectPage from './components/ProjectPage'
import { customerProjects } from './data/projects'

function Home() {
  return (
    <>
      <Nav />
      <main>
        <Hero />
        <Work />
        <Help />
        <Experience />
        <BeyondWork />
        <Credentials />
        <Skills />
        <AskMichael />
      </main>
      <Footer />
    </>
  )
}

/** Tiny path router: every page is pre-rendered at build time (see scripts/prerender.mjs). */
function App({ path }: { path: string }) {
  let page = <Home />
  const m = path.match(/^\/work\/([^/]+)$/)
  if (path === '/work') page = <WorkIndex />
  else if (path === '/ai') page = <AiPage />
  else if (m && customerProjects.some((p) => p.slug === m[1])) page = <ProjectPage slug={m[1]} />
  return (
    <AgentProvider>
      {page}
      <AgentDock />
    </AgentProvider>
  )
}

export default App
