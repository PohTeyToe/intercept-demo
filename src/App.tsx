import { useState } from 'react'
import { fetchedAt } from './data.ts'
import type { Stage } from './lib/types.ts'
import { Engine } from './engine/Engine.tsx'
import { Suite } from './sections/Suite.tsx'
import { Models } from './sections/Models.tsx'
import { Handoff } from './sections/Handoff.tsx'

const CASE_STUDY = 'https://interceptgroup.com/our-work/one-of-one/'

export default function App() {
  // Opens on a real recorded run where a check caught a sentence and the retry fixed it.
  const [caseId, setCaseId] = useState('nestle')
  const [model, setModel] = useState('opus')
  const [pulled, setPulled] = useState<string[]>([])
  const [stage, setStage] = useState<Stage | null>(null)
  const [own, setOwn] = useState<string | null>(null)
  const pick = (id: string) => {
    setCaseId(id)
    setStage(null)
  }
  const pull = (id: string) => setPulled((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id]))
  const open = (id: string, m: string) => {
    pick(id)
    setModel(m)
    document.getElementById('top')?.scrollIntoView({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })
  }

  return (
    <>
      <header className="bar wrap" id="top">
        <span className="mark">Snapshot engine, small</span>
        <nav aria-label="Page">
          <a href="#suite">Suite</a>
          <a href="#models">Model</a>
          <a href="#handoff">Handoff</a>
          <a href="https://github.com/PohTeyToe/intercept-demo" target="_blank" rel="noreferrer">
            Code
          </a>
        </nav>
      </header>

      <main>
        <section className="hero wrap" aria-labelledby="h1">
          <div className="hero-copy">
            <h1 id="h1">
              No person reads an AMD snapshot before the buyer does.
              <span>Six code checks do. Here are mine, running.</span>
            </h1>
            <p className="source">
              Their design, from Intercept’s{' '}
              <a href={CASE_STUDY} target="_blank" rel="noreferrer">
                AMD case study
              </a>
              : six automated checks, two retries, then pre-approved copy. Built by Abdallah Safi.
            </p>
            <p className="try">Try it: pull a claim, change the reader’s stage, or write your own version.</p>
          </div>
          <Engine
            key={`${caseId}|${model}`}
            own={own}
            setOwn={setOwn}
            caseId={caseId}
            model={model}
            pulled={pulled}
            stage={stage}
            onCase={pick}
            onModel={setModel}
            onPull={pull}
            onStage={setStage}
          />
        </section>

        <section className="band" id="suite" aria-labelledby="suite-h">
          <div className="wrap">
            <h2 id="suite-h">Change a rule, rerun the suite</h2>
            <p className="sub">
              Intercept reruns 108 test cases whenever the logic or prompt changes. This is the same idea on 38 cases and two models, run in your
              browser.
            </p>
            <Suite pulled={pulled} stage={stage ? { caseId, stage } : null} onPull={pull} onOpen={open} />
          </div>
        </section>

        <section className="wrap sect" id="models" aria-labelledby="models-h">
          <h2 id="models-h">Which model runs it</h2>
          <Models />
        </section>

        <section className="wrap sect" id="handoff" aria-labelledby="handoff-h">
          <h2 id="handoff-h">Handoff</h2>
          <Handoff />
        </section>
      </main>

      <footer className="foot">
        <div className="wrap">
          <p>
            Real: company facts from{' '}
            <a href="https://www.wikidata.org" target="_blank" rel="noreferrer">
              Wikidata
            </a>{' '}
            (CC0, fetched {fetchedAt}), every model output, time and cost estimate, and Intercept’s published design. Made up: the vendor Northwind
            Compute, its guide, claims library, customers and every reader’s answers. Five checks answer the reasons buyers dismiss vendor content in the Watchtower research on Intercept’s{' '}
            <a href="https://interceptgroup.com/insights/intelligent-content/" target="_blank" rel="noreferrer">
              Intelligent Content page
            </a>
            . Intercept didn’t ask for this and isn’t involved.
          </p>
          <p>
            Built by Abdallah Safi ·{' '}
            <a href="https://github.com/PohTeyToe" target="_blank" rel="noreferrer">
              github.com/PohTeyToe
            </a>
          </p>
        </div>
      </footer>
    </>
  )
}
