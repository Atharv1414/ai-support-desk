import { useState } from 'react'
import useTitle from '../hooks/useTitle.js'
import { data, filterSections, pct } from '../lib/desk.js'

const METHODS = [
  ['bm25', 'BM25', 'word matching, written from scratch'],
  ['semantic', 'Semantic', 'latent semantic analysis'],
  ['hybrid', 'Hybrid', 'both, merged by rank fusion'],
]

function Scores({ split, label }) {
  const r = data.retrieval[split]
  const best = Math.max(...METHODS.map(([k]) => r[k]['recall@3']))
  return (
    <div className="table-scroll" role="region" aria-label={`${label} search scores, scroll sideways on small screens`} tabIndex={0}>
      <table className="grid-table">
        <caption>{label}: {r.questions} questions, {r.unanswerable} of them with no answer in the help centre</caption>
        <thead>
          <tr><th scope="col">Method</th><th scope="col">Right section first</th><th scope="col">In the top three</th><th scope="col">Mean reciprocal rank</th></tr>
        </thead>
        <tbody>
          {METHODS.map(([k, name, how]) => (
            <tr key={k}>
              <th scope="row">{name}<span className="grid-table__means">{how}</span></th>
              <td className="heat" style={{ '--v': r[k]['recall@1'] }}>{pct(r[k]['recall@1'])}</td>
              <td className="heat" style={{ '--v': r[k]['recall@3'] }}>{pct(r[k]['recall@3'])}{r[k]['recall@3'] === best && <span className="visually-hidden"> (best)</span>}</td>
              <td className="heat" style={{ '--v': r[k].mrr }}>{r[k].mrr.toFixed(2)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

export default function HelpCentre() {
  useTitle('Help centre')
  const [query, setQuery] = useState('')
  const r = data.retrieval
  const found = filterSections(data.sections, query)
  return (
    <div className="wrap page">
      <h1>The help centre the agent answers from</h1>
      <p className="lede">
        {r.sections} short sections. The agent may only quote a section the search found, and when the best match scores under{' '}
        {r.tuned_floor.toFixed(2)} it says nothing and hands over instead.
      </p>

      <section className="section" aria-labelledby="scores-title">
        <h2 id="scores-title">Does search find the right section?</h2>
        <p className="lede">The refusal threshold was tuned on the first set of questions and is reported on the second, which it never saw.</p>
        <div className="pair">
          <Scores split="dev" label="Tuning questions" />
          <Scores split="test" label="Held-out questions" />
        </div>
        <dl className="kpis">
          <div><dt>Stays quiet when there is no answer</dt><dd>{pct(r.test.refuses_unanswerable)}</dd></div>
          <div><dt>Stays quiet when there was one</dt><dd>{pct(r.test.refuses_answerable)}</dd></div>
        </dl>
        <p className="note">Held-out numbers. Fusing the two methods did not beat plain BM25 on these questions. Refusals go to a person, so a wrong refusal costs time, not a wrong answer.</p>
      </section>

      <section className="section" aria-labelledby="browse-title">
        <h2 id="browse-title">Read the sections</h2>
        <label className="field">
          <span className="field__label">Filter</span>
          <span className="field__hint" id="filter-hint">A plain word filter for reading. The agent itself uses the BM25 search above.</span>
          <input type="search" value={query} aria-describedby="filter-hint" onChange={(e) => setQuery(e.target.value)} placeholder="refund, kettle, courier…" />
        </label>
        <p role="status" className="count">{found.length} of {r.sections} sections</p>
        <div className="sections">
          {found.map(([id, s]) => (
            <article key={id} className="help">
              <h3 className="help__title">{s.title}</h3>
              <p>{s.text}</p>
              <p className="help__id"><code>{id}</code></p>
            </article>
          ))}
        </div>
      </section>
    </div>
  )
}
