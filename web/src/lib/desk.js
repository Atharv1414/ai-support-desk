// Reading the recording. Everything shown on the site comes from recorded.json, which
// scripts/export_demo.py writes from a real run of the Python code: nothing here makes up results.
import recorded from '../recorded.json'

export const data = recorded

export const pct = (v, d = 0) => `${(100 * v).toFixed(d)}%`
export const points = (v, d = 1) => `${v >= 0 ? '+' : ''}${(100 * v).toFixed(d)}`

export const STATUS = {
  waiting: 'Needs you',
  with_person: 'With a person',
  answered: 'Answered',
}

export const TOOLS = {
  list_orders: 'Listed the customer’s orders',
  find_order: 'Looked up the order',
  search_help: 'Searched the help centre',
  cancel_order: 'Cancelled the order',
  start_return: 'Started a return',
  issue_refund: 'Asked to refund',
  escalate: 'Handed over to a person',
}

/** The gate's limits, as set in src/desk/ml/registry.py and src/desk/ml/drift.py. */
export const LIMITS = { ece: 0.12, intentDrop: 0.17, psiWarn: 0.1, psiAlarm: 0.25 }

/** A ticket as it stands after the visitor's decision, if the recording has one for it. */
export function withDecision(ticket, decision) {
  const after = decision && ticket.after?.[decision]
  return after ? { ...ticket, status: after.status, steps: [...ticket.steps, ...after.steps], decided: decision } : ticket
}

/** Pair each tool call with its result, so the trace reads as one line per action. */
export function trace(steps) {
  const out = []
  for (const s of steps) {
    if (s.kind === 'result') {
      const open = out.findLast((x) => x.kind === 'call' && x.tool === s.tool && !x.result)
      if (open) {
        open.result = s
        continue
      }
    }
    out.push({ ...s })
  }
  return out
}

/** One plain sentence for a step of the trace. */
export function say(step) {
  switch (step.kind) {
    case 'triage':
      return `Sorted as ${step.intent}, ${pct(step.confidence)} sure (${step.model})`
    case 'safety':
      return `Stopped: the message mentions “${step.matched}”`
    case 'call': {
      const what = TOOLS[step.tool] ?? step.tool
      const d = step.result?.data
      if (step.tool === 'search_help') return d?.found ? `${what}: found ${d.sections.length} ${d.sections.length === 1 ? 'section' : 'sections'}` : `${what}: nothing good enough`
      if (step.tool === 'find_order' && d?.item) return `${what}: ${d.item}, ${d.status}`
      if (step.tool === 'issue_refund' && d?.refunded) return `${what}: £${d.refunded} paid after a person approved`
      if (step.tool === 'issue_refund' && d?.declined) return `${what}: declined, no money moved`
      if (step.result?.error) return `${what}: refused`
      return what
    }
    case 'approval':
      return `Waiting for a person to approve £${Number(step.args.amount).toFixed(2)}`
    case 'decision':
      return step.approved ? 'You approved it' : 'You declined it'
    case 'handover':
      return `Handed to a person: ${step.reason.toLowerCase()}`
    case 'reply':
      return 'Wrote the reply'
    case 'result':
      return step.data?.refunded ? `Refunded £${step.data.refunded}` : step.data?.declined ? 'No money moved' : TOOLS[step.tool] ?? step.tool
    default:
      return step.kind
  }
}

/** Split a reply into text and citations. */
export function cite(text) {
  return text
    .split(/(\[[a-z0-9-]+#[a-z0-9-]+\])/)
    .filter(Boolean)
    .map((part) => (/^\[.+#.+\]$/.test(part) ? { id: part.slice(1, -1) } : { text: part }))
}

/** The reply a ticket ended with, if it has one. */
export const replyOf = (ticket) => ticket.steps.findLast((s) => s.kind === 'reply') ?? null

/** Order references a message mentions, such as HF-21090. */
export const refsIn = (text) => text.match(/HF-\d{5}/g) ?? []

/** Mistakes grouped by what the message really was, largest group first. */
export function mistakesBy(mistakes) {
  const groups = {}
  for (const m of mistakes) (groups[m.truth] ??= []).push(m)
  return Object.entries(groups).sort((a, b) => b[1].length - a[1].length || a[0].localeCompare(b[0]))
}

export const champion = () => data.models.find((m) => m.version === data.champion)

/** A plain word filter over the help centre. Not the ranker the agent uses: that is BM25 in Python. */
export function filterSections(sections, query) {
  const words = query.toLowerCase().split(/\W+/).filter(Boolean)
  return Object.entries(sections).filter(([, s]) => {
    const hay = `${s.title} ${s.text}`.toLowerCase()
    return words.every((w) => hay.includes(w))
  })
}
