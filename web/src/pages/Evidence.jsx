import { useState } from 'react'
import useTitle from '../hooks/useTitle.js'
import { champion, data, LIMITS, mistakesBy, pct, points } from '../lib/desk.js'

const INTENTS = Object.keys(data.intents)

/** Accuracy on the 120 test messages, with each model's 95% interval as a line. */
function Accuracy({ models }) {
  const W = 640
  const row = 54
  const H = models.length * row + 34
  const x = (v) => 170 + v * (W - 190)
  return (
    <figure className="chart">
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={models.map((m) => `${m.version}: ${pct(m.metrics.accuracy, 1)}, interval ${pct(m.metrics.interval[0], 1)} to ${pct(m.metrics.interval[1], 1)}`).join('; ')}>
        {[0, 0.25, 0.5, 0.75, 1].map((t) => (
          <g key={t} className="chart__grid">
            <line x1={x(t)} x2={x(t)} y1="6" y2={H - 24} />
            <text x={x(t)} y={H - 6} textAnchor="middle">{pct(t)}</text>
          </g>
        ))}
        {models.map((m, i) => {
          const y = 28 + i * row
          const [lo, hi] = m.metrics.interval
          return (
            <g key={m.version} className={`chart__model${m.version === data.champion ? ' chart__model--champion' : ''}`}>
              <text className="chart__label" x="0" y={y + 5}>{m.version}</text>
              <line className="chart__interval" x1={x(lo)} x2={x(hi)} y1={y} y2={y} />
              <circle className="chart__dot" cx={x(m.metrics.accuracy)} cy={y} r="7" />
              <text className="chart__value" x={x(hi) + 10} y={y + 5}>{pct(m.metrics.accuracy, 1)}</text>
            </g>
          )
        })}
      </svg>
      <figcaption>Dots are accuracy on 120 hand-written test messages; lines are 95% intervals. Ten intents, so guessing gets about 10%.</figcaption>
    </figure>
  )
}

/** How sure the model said it was, against how often it was right. A straight diagonal is honest. */
function Reliability({ bins }) {
  const S = 260
  const p = 34
  const at = (v) => p + v * (S - p - 8)
  const y = (v) => S - p - v * (S - p - 8)
  return (
    <figure className="chart chart--square">
      <svg viewBox={`0 0 ${S} ${S}`} role="img" aria-label={`Calibration: ${bins.map((b) => `${pct(b.confidence)} sure, ${pct(b.accuracy)} right over ${b.n}`).join('; ')}`}>
        <line className="chart__diagonal" x1={at(0)} y1={y(0)} x2={at(1)} y2={y(1)} />
        <line className="chart__axis" x1={at(0)} y1={y(0)} x2={at(1)} y2={y(0)} />
        <line className="chart__axis" x1={at(0)} y1={y(0)} x2={at(0)} y2={y(1)} />
        {bins.map((b, i) => (
          <circle key={i} className="chart__bin" cx={at(b.confidence)} cy={y(b.accuracy)} r={3 + Math.sqrt(b.n) * 1.4} />
        ))}
        <text className="chart__tick" x={at(0.5)} y={S - 8} textAnchor="middle">how sure it said it was</text>
        <text className="chart__tick" transform={`translate(11 ${y(0.5)}) rotate(-90)`} textAnchor="middle">how often right</text>
      </svg>
    </figure>
  )
}

function Gate({ model }) {
  const g = model.gate
  if (model.version === data.champion) {
    return <p className="gate gate--pass">In service. As the first model it set the bar the others had to clear.</p>
  }
  return (
    <div className={`gate ${g.passed ? 'gate--pass' : 'gate--fail'}`}>
      <p className="gate__verdict">{g.passed ? 'Passed the gate' : 'Refused by the gate'}</p>
      <ul className="gate__checks">
        {Object.entries(g.checks).map(([name, ok]) => (
          <li key={name} className={ok ? 'ok' : 'no'}>
            <span className="visually-hidden">{ok ? 'Passed: ' : 'Failed: '}</span>
            <span aria-hidden="true">{ok ? '✓' : '✕'}</span> {name}
            {name.startsWith('more accurate') && g.gain && (
              <span className="gate__detail"> ({points(g.gain.gain)} points, interval {points(g.gain.low)} to {points(g.gain.high)})</span>
            )}
            {name.startsWith('no intent') && g.worst_intent && (
              <span className="gate__detail"> (worst: {g.worst_intent.intent}, {points(-g.worst_intent.drop)} points; limit {points(-LIMITS.intentDrop)})</span>
            )}
            {name.startsWith('confidence') && (
              <span className="gate__detail"> (calibration error {pct(g.ece, 1)}; limit {pct(LIMITS.ece)})</span>
            )}
          </li>
        ))}
      </ul>
    </div>
  )
}

function Mistakes() {
  const groups = mistakesBy(data.mistakes)
  const [truth, setTruth] = useState(groups[0][0])
  const list = groups.find(([k]) => k === truth)[1]
  return (
    <section className="section" aria-labelledby="mistakes-title">
      <h2 id="mistakes-title">All {data.mistakes.length} mistakes of the model in service</h2>
      <p className="lede">Pick what a message really was to read the ones {champion().version} got wrong.</p>
      <div className="chips" role="group" aria-label="What the message really was">
        {groups.map(([k, l]) => (
          <button key={k} type="button" className="chip" aria-pressed={truth === k} onClick={() => setTruth(k)}>
            {k} <span className="chip__count">{l.length}</span>
          </button>
        ))}
      </div>
      <ul className="mistakes" aria-live="polite">
        {list.map((m, i) => (
          <li key={i}>
            <p className="mistakes__text">“{m.text}”</p>
            <p className="mistakes__said">Really {m.truth}; it said <strong>{m.said}</strong></p>
          </li>
        ))}
      </ul>
    </section>
  )
}

export default function Evidence() {
  useTitle('Evidence')
  const models = data.models
  const lora = models.find((m) => m.training)
  const [pick, setPick] = useState(data.champion)
  const chosen = models.find((m) => m.version === pick)
  return (
    <div className="wrap page">
      <h1>Is the sorting any good?</h1>
      <p className="lede">
        Three models were tested on the same 120 hand-written messages. A gate decides which one serves; it needs a gain
        beyond chance, no intent much worse, and honest confidence. These are the numbers as they came out.
      </p>

      <section className="section" aria-labelledby="acc-title">
        <h2 id="acc-title">Accuracy</h2>
        <Accuracy models={models} />
      </section>

      <section className="section" aria-labelledby="models-title">
        <h2 id="models-title">The three models and the gate</h2>
        <div className="models">
          {models.map((m) => (
            <article key={m.version} className="model">
              <h3 className="model__name">{m.version}</h3>
              <p className="model__kind">{m.kind}</p>
              <dl className="facts">
                <div><dt>Accuracy</dt><dd>{pct(m.metrics.accuracy, 1)}</dd></div>
                <div><dt>Macro F1</dt><dd>{pct(m.metrics.macro_f1, 1)}</dd></div>
                <div><dt>Calibration error</dt><dd>{pct(m.metrics.ece, 1)}</dd></div>
              </dl>
              <Gate model={m} />
            </article>
          ))}
        </div>
        {lora && (
          <p className="note">
            {lora.version} trains {lora.training.trainable.toLocaleString('en-GB')} numbers beside {lora.training.parameters.toLocaleString('en-GB')} frozen ones:
            rank {lora.training.rank}, {lora.training.epochs} epochs, {lora.training.steps} steps, loss from {lora.training.first_loss.toFixed(2)} to{' '}
            {lora.training.last_loss.toFixed(4)}. The near-zero loss on {lora.train_size.toLocaleString('en-GB')} template messages, against{' '}
            {pct(lora.metrics.accuracy)} on hand-written ones, is the gap between practice and the real thing.
          </p>
        )}
      </section>

      <section className="section" aria-labelledby="intent-title">
        <h2 id="intent-title">Right answers by intent</h2>
        <div className="table-scroll" role="region" aria-label="Accuracy by intent, scrolls sideways on small screens" tabIndex={0}>
          <table className="grid-table">
            <thead>
              <tr>
                <th scope="col">Intent</th>
                {models.map((m) => <th key={m.version} scope="col">{m.version}</th>)}
              </tr>
            </thead>
            <tbody>
              {INTENTS.map((k) => (
                <tr key={k}>
                  <th scope="row">{k}<span className="grid-table__means">{data.intents[k]}</span></th>
                  {models.map((m) => {
                    const v = m.metrics.per_intent[k]
                    return (
                      <td key={m.version} style={{ '--v': v }} className="heat">{pct(v)}</td>
                    )
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="note">Each intent has 12 test messages, so one message is 8 points.</p>
      </section>

      <section className="section" aria-labelledby="cal-title">
        <h2 id="cal-title">Does it know when it is unsure?</h2>
        <div className="calibration">
          <div>
            <div className="chips" role="group" aria-label="Model">
              {models.map((m) => (
                <button key={m.version} type="button" className="chip" aria-pressed={pick === m.version} onClick={() => setPick(m.version)}>{m.version}</button>
              ))}
            </div>
            <Reliability bins={chosen.metrics.reliability} />
          </div>
          <div>
            <p>
              Points on the diagonal mean the model is as sure as it is right. {chosen.version}’s calibration error is{' '}
              <strong>{pct(chosen.metrics.ece, 1)}</strong>, after scaling its scores by a temperature of {chosen.metrics.temperature.toFixed(2)}.
            </p>
            <table className="small-table">
              <caption>If the desk only answers the messages it is surest of</caption>
              <thead><tr><th scope="col">Answers</th><th scope="col">Right</th></tr></thead>
              <tbody>
                {chosen.metrics.selective.map((s) => (
                  <tr key={s.handled}><td>{pct(s.handled)}</td><td>{pct(s.accuracy, 1)}</td></tr>
                ))}
              </tbody>
            </table>
            <p className="note">The desk sends anything below {pct(data.min_confidence)} sure to a person.</p>
          </div>
        </div>
      </section>

      <Mistakes />

      <section className="section" aria-labelledby="drift-title">
        <h2 id="drift-title">Would we notice if the mail changed?</h2>
        <p className="lede">
          Four kinds of mail run past the drift monitor. It compares the mix of intents and of confidence with the training mail using the
          population stability index (warn at {LIMITS.psiWarn}, alarm at {LIMITS.psiAlarm}), and counts words it has never seen.
        </p>
        <div className="table-scroll" role="region" aria-label="Drift checks, scrolls sideways on small screens" tabIndex={0}>
          <table className="drift">
            <thead>
              <tr><th scope="col">Mail</th><th scope="col">Intent mix</th><th scope="col">Confidence</th><th scope="col">New words</th><th scope="col">Result</th></tr>
            </thead>
            <tbody>
              {data.drift.map((d) => (
                <tr key={d.name}>
                  <th scope="row">{d.name}</th>
                  <td>{d.intent_psi.toFixed(2)}</td>
                  <td>{d.confidence_psi.toFixed(2)}</td>
                  <td>{pct(d.new_words, 1)} <span className="drift__usual">(usually {pct(d.usual_new_words, 1)})</span></td>
                  <td><span className={`badge badge--${d.state}`}>{d.state}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="note">It is jumpy at this size: ordinary mail of the same kind already warns.</p>
      </section>
    </div>
  )
}
