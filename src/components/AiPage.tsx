import AiPractice from './AiPractice'
import Faq from './Faq'
import Footer from './Footer'
import Nav from './Nav'

/** /ai: how Michael works with AI, plus the common questions. Both used to sit at the bottom of the home page. */
export default function AiPage() {
  return (
    <>
      <Nav />
      <main>
        <h1 className="sr-only">How Michael Breeden works with AI, and common questions</h1>
        <AiPractice />
        <Faq />
      </main>
      <Footer />
    </>
  )
}
