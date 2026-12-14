import { useState } from 'react'
import { ArrowUp, CodeXml } from 'lucide-react'
import { cases, runFor } from './data.ts'
import type { Stage } from './lib/types.ts'
import { Brand, Proof } from './engine/Proof.tsx'
import { Engine } from './engine/Engine.tsx'
import { Suite } from './sections/Suite.tsx'
import { Models } from './sections/Models.tsx'
import { Handoff } from './sections/Handoff.tsx'
import { External, REPO } from './ui.tsx'

export default function App() {
  const [caseId, setCaseId] = useState('nestle')
  const [model, setModel] = useState('opus')
  const [pulled, setPulled] = useState<string[]>([])
  const [stage, setStage] = useState<Stage | null>(null)
  const current = cases.find((c) => c.id === caseId)!
  const pick = (id: string, m: string) => {
    if (id !== caseId) setStage(null)
    setCaseId(id)
    setModel(m)
  }
  const pull = (id: string) => setPulled((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id]))
  const open = (id: string, m: string) => {
    pick(id, m)
    document.getElementById('break')?.scrollIntoView()
  }

  return (
    <div className="wrap">
      <header id="top">
        <Brand />
        <nav aria-label="Page">
          <a href="#break">Break it</a>
          <a href="#suite">All drafts</a>
          <a href="#models">Model table</a>
          <a href="#handoff">Handoff</a>
        </nav>
        <External className="code-link" href={REPO}>
          <CodeXml size={18} /> Code
        </External>
      </header>
      <main>
        <Proof />
        <section className="panel section" id="break">
          <Engine
            key={caseId + model}
            base={current}
            run={runFor(model, caseId)!}
            model={model}
            stage={stage}
            pulled={pulled}
            onPick={pick}
            onStage={setStage}
            onPull={pull}
          />
        </section>
        <Suite
          pulled={pulled}
          stage={stage ? { caseId, stage } : null}
          onPull={pull}
          onOpen={open}
          reset={() => {
            setStage(null)
            setPulled([])
          }}
        />
        <Models />
        <Handoff />
      </main>
      <footer>
        <div>
          <strong>One-of-One Snapshots, Checked by Code</strong>
          <br />
          Independent demo by <External href="https://github.com/PohTeyToe">Abdallah Safi</External>. Intercept didn’t commission
          or participate in it.
        </div>
        <a href="#top" className="round" aria-label="Back to top">
          <ArrowUp size={18} />
        </a>
      </footer>
    </div>
  )
}
