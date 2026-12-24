import { customerProjects, personalProjects } from '../data/projects'
import PageShell from './PageShell'
import WorkList from './WorkList'
import Tapes from './zine/Tapes'

export default function WorkIndex() {
  return (
    <PageShell>
      <section className="toc">
        <h1>
          <span className="vh">Work</span>
          <img src="/zine/art/thework.webp" alt="" style={{ width: 'min(84vw,620px)', transform: 'rotate(-1.5deg)' }} width={1400} height={250} />
        </h1>
        <p className="intro">
          Working software I built for enterprise teams: Slackbot skills, MCP servers and Slack and Salesforce integrations.
          Customer details are redacted, and each write-up says what is proven and what is not.
        </p>
        <WorkList projects={customerProjects} detail />
      </section>
      <Tapes projects={personalProjects} full />
    </PageShell>
  )
}
