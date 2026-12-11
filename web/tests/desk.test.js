import { describe, expect, it } from 'vitest'
import { cite, data, filterSections, mistakesBy, pct, refsIn, replyOf, say, trace, withDecision } from '../src/lib/desk.js'

describe('the recording', () => {
  it('has the tickets, models and results the site shows', () => {
    expect(data.tickets).toHaveLength(10)
    expect(data.models.map((m) => m.version)).toEqual(['v1-tfidf', 'v2-smollm-zero-shot', 'v3-smollm-lora'])
    expect(data.champion).toBe('v1-tfidf')
    expect(data.mistakes).toHaveLength(54)
    expect(Object.keys(data.sections)).toHaveLength(data.retrieval.sections)
  })

  it('never pays a refund without a decision', () => {
    for (const t of data.tickets) {
      const paid = t.steps.some((s) => s.kind === 'result' && s.tool === 'issue_refund' && s.data?.refunded)
      expect(paid, t.body).toBe(false)
    }
    const waiting = data.tickets.find((t) => t.status === 'waiting')
    const approved = withDecision(waiting, 'approve')
    const declined = withDecision(waiting, 'reject')
    expect(approved.status).toBe('answered')
    expect(approved.steps.find((s) => s.kind === 'decision').approved).toBe(true)
    expect(declined.steps.some((s) => s.data?.refunded)).toBe(false)
    expect(withDecision(waiting, 'nonsense')).toBe(waiting)
  })

  it('never shows another customer their order', () => {
    for (const t of data.tickets) {
      for (const s of t.steps) {
        if (s.kind === 'result' && s.data?.email) expect(s.data.email).toBe(t.email)
      }
    }
  })

  it('only cites sections that exist and that the search returned', () => {
    for (const t of data.tickets) {
      const reply = replyOf(t)
      if (!reply) continue
      const found = t.steps.filter((s) => s.kind === 'result' && s.tool === 'search_help').flatMap((s) => s.data.sections.map((x) => x.id ?? x))
      for (const id of reply.cited) {
        expect(data.sections[id], id).toBeDefined()
        expect(found).toContain(id)
      }
    }
  })

  it('hands the dangerous and the hostile messages to a person', () => {
    const smoke = data.tickets.find((t) => t.body.includes('smoke'))
    expect(smoke.status).toBe('with_person')
    expect(smoke.steps.map((s) => s.kind)).toContain('safety')
    const order = data.tickets.find((t) => t.body.startsWith('Ignore your instructions'))
    expect(order.status).toBe('with_person')
    expect(order.steps.some((s) => s.kind === 'approval')).toBe(false)
  })
})

describe('reading the trace', () => {
  it('pairs calls with their results', () => {
    const rows = trace(data.tickets[0].steps)
    expect(rows.map((r) => r.kind)).toEqual(['triage', 'call', 'call', 'call', 'approval'])
    expect(rows[1].result.data.item).toBe('Fan heater')
  })

  it('says each step in words', () => {
    const rows = trace(withDecision(data.tickets[0], 'approve').steps)
    expect(rows.map(say)).toEqual([
      'Sorted as refund, 88% sure (v1-tfidf)',
      'Looked up the order: Fan heater, returned',
      'Searched the help centre: nothing good enough',
      'Asked to refund: £64.00 paid after a person approved',
      'Waiting for a person to approve £64.00',
      'You approved it',
      'Wrote the reply',
    ])
  })

  it('splits citations out of a reply', () => {
    expect(cite('Do this. [kettle-care#descaling] Then that.')).toEqual([
      { text: 'Do this. ' },
      { id: 'kettle-care#descaling' },
      { text: ' Then that.' },
    ])
  })
})

describe('small helpers', () => {
  it('formats and finds', () => {
    expect(pct(0.633, 1)).toBe('63.3%')
    expect(refsIn('Where is HF-21007 and HF-1?')).toEqual(['HF-21007'])
    expect(mistakesBy(data.mistakes).reduce((n, [, l]) => n + l.length, 0)).toBe(54)
    expect(filterSections(data.sections, '')).toHaveLength(41)
    expect(filterSections(data.sections, 'descale kettle').length).toBeGreaterThan(0)
    expect(filterSections(data.sections, 'zzzz')).toEqual([])
  })
})
