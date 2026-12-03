import Header from '../components/Header'
import Footer from '../components/Footer'
import termini from './termini.txt?raw'
import allegato from './allegato-a.txt?raw'

function renderDocument(document: string) {
  return document.trim().split('\n').filter(line => line.trim()).map((line, index) =>
    /^(Art\. \d+|A\.\d+\s)/.test(line)
      ? <h2 key={index}>{line}</h2>
      : <p key={index}>{line.trim()}</p>,
  )
}

export default function TerminiPage() {
  const [, ...corpo] = termini.split('\n')
  const [, , ...clausole] = allegato.split('\n')

  return (
    <div className="landing">
      <Header />
      <main className="page-main">
        <section className="section legal-page">
          <div className="container legal-page__container">
            <h1>Termini e Condizioni Generali di Utilizzo della Piattaforma Elpyo</h1>
            <p><a href="#allegato-a">Allegato A — Condizioni specifiche per categoria di attività</a></p>
            <p><a href="/privacy">Informativa sulla privacy</a></p>
            {renderDocument(corpo.join('\n'))}
            <section id="allegato-a">
              <h2>Allegato A — Condizioni specifiche per categoria di attività</h2>
              {renderDocument(clausole.join('\n'))}
            </section>
          </div>
        </section>
      </main>
      <Footer />
    </div>
  )
}
