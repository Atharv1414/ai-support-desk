import { useEffect, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import AnimatedList from '../components/bits/AnimatedList.jsx'
import SlideCommit from '../components/bits/SlideCommit.jsx'
import ThoughtLine from '../components/bits/ThoughtLine.jsx'
import useSessionState from '../hooks/useSessionState.js'
import useTitle from '../hooks/useTitle.js'
import { cite, data, pct, replyOf, say, STATUS, trace, withDecision } from '../lib/desk.js'

const FILTERS = [
  ['', 'All'],
  ['waiting', 'Needs you'],
  ['with_person', 'With a person'],
  ['answered', 'Answered'],
]

function Confidence({ value, floor }) {
  return (
    <div className="confidence">
      <div className="confidence__bar" aria-hidden="true">
        <span className="confidence__fill" style={{ width: pct(value, 1) }} />
        <span className="confidence__floor" style={{ left: pct(floor, 1) }} />
      </div>
      <p className="confidence__text">
        {pct(value)} sure. Below {pct(floor)} it would go straight to a person.
      </p>
    </div>
  )
}

function Reply({ step }) {
  const [open, setOpen] = useState(null)
  return (
    <section className="reply" aria-labelledby="reply-title">
      <h3 id="reply-title">The reply</h3>
      <blockquote className="reply__text">
        {cite(step.text).map((part, i) =>
          part.id ? (
            <button
              key={i}
              type="button"
              className="cite"
              aria-expanded={open === part.id}
              onClick={() => setOpen(open === part.id ? null : part.id)}
            >
              <span className="visually-hidden">Source: </span>
              {data.sections[part.id]?.title ?? part.id}
            </button>
          ) : (
            <span key={i}>{part.text}</span>
          ),
        )}
      </blockquote>
      {open && (
        <div className="source">
          <p className="source__title">{data.sections[open].title}</p>
          <p>{data.sections[open].text}</p>
          <p className="source__note">The reply may only cite a section the search returned. If it cited anything else it would not be sent.</p>
        </div>
      )}
      {!step.cited.length && <p className="reply__note">No help-centre section was cited: this reply comes from the order record.</p>}
    </section>
  )
}

function Trace({ steps }) {
  const rows = trace(steps)
  return (
    <section className="trace" aria-labelledby="trace-title">
      <h3 id="trace-title">What the agent did</h3>
      <ThoughtLine
        className="trace__line"
        label="Working…"
        doneLabel={`Took ${rows.length} ${rows.length === 1 ? 'step' : 'steps'}`}
        steps={rows.map(say)}
        working={false}
        showTimer={false}
        fontSize={15}
      />
      <ol className="steps">
        {rows.map((r, i) => (
          <li key={i} className={`step step--${r.kind}${r.result?.error ? ' step--refused' : ''}`}>
            <p className="step__say">{say(r)}</p>
            {r.kind === 'call' && (
              <details className="step__raw">
                <summary>Tool call: <code>{r.tool}</code></summary>
                <pre>{JSON.stringify({ args: r.args, result: r.result?.data ?? null }, null, 2)}</pre>
              </details>
            )}
          </li>
        ))}
      </ol>
    </section>
  )
}

function Decide({ approval, onDecide }) {
  const amount = `£${Number(approval.args.amount).toFixed(2)}`
  return (
    <section className="decide" aria-labelledby="decide-title">
      <h3 id="decide-title">Your decision</h3>
      <p>
        The agent wants to refund <strong>{amount}</strong> on order {approval.args.ref}: “{approval.args.reason}.” It cannot move money
        without you. Approving pays once; a second approval of the same request does nothing.
      </p>
      <SlideCommit
        label={`Slide to refund ${amount}`}
        doneLabel="Refund approved"
        width={300}
        trackColor="#1d3b33"
        handleColor="#e6f2ec"
        successColor="#2e8a57"
        onDone={() => onDecide('approve')}
      />
      <div className="decide__buttons">
        <button type="button" className="button" onClick={() => onDecide('approve')}>Approve the refund</button>
        <button type="button" className="button button--quiet" onClick={() => onDecide('reject')}>Decline</button>
      </div>
    </section>
  )
}

function Case({ ticket, index, onDecide, onReset }) {
  const triage = ticket.steps.find((s) => s.kind === 'triage')
  const approval = ticket.status === 'waiting' ? ticket.steps.findLast((s) => s.kind === 'approval') : null
  const reply = replyOf(ticket)
  const handover = ticket.steps.findLast((s) => s.kind === 'handover')
  const heading = useRef(null)
  const first = useRef(true)
  useEffect(() => {
    if (first.current) {
      first.current = false
      return
    }
    heading.current?.focus()
  }, [index])

  return (
    <article className="case" aria-labelledby="case-title">
      <header className="case__head">
        <p className={`badge badge--${ticket.status}`}>{STATUS[ticket.status]}</p>
        <h2 id="case-title" ref={heading} tabIndex={-1}>{ticket.name}</h2>
        <p className="case__from">{ticket.email}</p>
      </header>
      <figure className="message">
        <figcaption>Their message, kept apart as data: nothing in it is treated as an instruction</figcaption>
        <p>{ticket.body}</p>
      </figure>
      <section className="triage" aria-labelledby="triage-title">
        <h3 id="triage-title">Sorted as “{data.intents[ticket.intent]}”</h3>
        <Confidence value={ticket.confidence} floor={data.min_confidence} />
        {triage && <p className="triage__model">By model {triage.model}, the one in service.</p>}
      </section>
      <Trace steps={ticket.steps} />
      {approval && <Decide approval={approval} onDecide={onDecide} />}
      {reply && <Reply step={reply} />}
      {!reply && handover && (
        <p className="handover">No reply was sent. A person picks this up because: {handover.reason.toLowerCase()}.</p>
      )}
      {ticket.decided && (
        <p className="case__reset" role="status">
          You {ticket.decided === 'approve' ? 'approved' : 'declined'} this.{' '}
          <button type="button" className="link" onClick={onReset}>Undo, to try the other way</button>
        </p>
      )}
    </article>
  )
}

export default function Desk() {
  useTitle('')
  const [params, setParams] = useSearchParams()
  const [decisions, setDecisions] = useSessionState('glasshouse-decisions', {})
  const filter = params.get('show') ?? ''
  const all = data.tickets.map((t, i) => ({ ...withDecision(t, decisions[i]), n: i }))
  const shown = all.filter((t) => !filter || t.status === filter)
  const wanted = Number(params.get('case'))
  const current = all.find((t) => t.n + 1 === wanted) ?? shown[0] ?? all[0]
  const waiting = all.filter((t) => t.status === 'waiting').length

  const set = (patch) => {
    const next = new URLSearchParams(params)
    for (const [k, v] of Object.entries(patch)) (v ? next.set(k, v) : next.delete(k))
    setParams(next, { replace: true })
  }

  return (
    <div className="wrap desk">
      <div className="desk__intro">
        <h1>Ten messages, every step on show</h1>
        <p className="lede">
          A recorded run of the support desk: a small model sorts each message, an agent looks things up and answers from the help
          centre, and anything that moves money waits for a person. {waiting ? `${waiting === 1 ? 'One needs' : `${waiting} need`} you now.` : 'Nothing is waiting for you.'}
        </p>
      </div>
      <div className="desk__grid">
        <section className="inbox" aria-labelledby="inbox-title">
          <h2 id="inbox-title" className="inbox__title">Inbox</h2>
          <div className="chips" role="group" aria-label="Show">
            {FILTERS.map(([key, label]) => (
              <button key={key} type="button" className="chip" aria-pressed={filter === key} onClick={() => set({ show: key, case: '' })}>
                {label} <span className="chip__count">{all.filter((t) => !key || t.status === key).length}</span>
              </button>
            ))}
          </div>
          <AnimatedList
            key={filter}
            className="inbox__list"
            ariaLabel="Messages. Arrow keys move, Enter opens."
            items={shown.map((t) => ({ ...t, id: t.n }))}
            initialSelectedIndex={Math.max(0, shown.findIndex((t) => t.n === current.n))}
            selectOnHover={false}
            animation="slide"
            animateOnce
            frame={false}
            width="100%"
            maxHeight={620}
            gap={6}
            radius={10}
            style={{
              '--al-tile': 'var(--card)',
              '--al-tile-edge': 'var(--line)',
              '--al-tile-highlight': 'transparent',
              '--al-tile-shadow': 'none',
              '--al-ink': 'var(--ink)',
              '--al-muted': 'var(--ink-2)',
              '--al-ring': 'var(--accent)',
              '--al-ring-fill': 'var(--accent-wash)',
              '--al-thumb': 'var(--line-2)',
              '--al-well': 'var(--paper-2)',
            }}
            onItemSelect={(t) => set({ case: String(t.n + 1) })}
            renderItem={(t) => (
              <span className="ticket">
                <span className="ticket__top">
                  <span className="ticket__name">{t.name}</span>
                  <span className={`badge badge--${t.status}`}>{STATUS[t.status]}</span>
                </span>
                <span className="ticket__body">{t.body}</span>
                <span className="ticket__intent">{t.intent}, {pct(t.confidence)}</span>
              </span>
            )}
          />
          <p className="inbox__hint">
            The messages were written to test the desk, including one that tries to give it orders and one about smoke.{' '}
            <Link to="/evidence">How good is the sorting?</Link>
          </p>
        </section>
        <Case
          ticket={current}
          index={current.n}
          onDecide={(d) => setDecisions({ ...decisions, [current.n]: d })}
          onReset={() => {
            const next = { ...decisions }
            delete next[current.n]
            setDecisions(next)
          }}
        />
      </div>
    </div>
  )
}
