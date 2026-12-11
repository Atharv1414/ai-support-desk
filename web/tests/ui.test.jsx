import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it } from 'vitest'
import App from '../src/App.jsx'

const at = (path) => render(<MemoryRouter initialEntries={[path]}><App /></MemoryRouter>)

describe('the desk', () => {
  it('opens on the message that needs a decision, and approving answers it', async () => {
    at('/')
    const article = screen.getByRole('article')
    expect(within(article).getByRole('heading', { level: 2 })).toHaveTextContent('Cal Dunn')
    expect(within(article).getByText('Needs you')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Approve the refund' }))
    expect(within(article).getByText('Answered')).toBeInTheDocument()
    expect(screen.getByText(/Your refund of £64.00 has been approved/)).toBeInTheDocument()
    expect(screen.getByText(/^You approved this/)).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Undo, to try the other way' }))
    await userEvent.click(screen.getByRole('button', { name: 'Decline' }))
    expect(screen.getByText(/A colleague has looked at your refund/)).toBeInTheDocument()
  })

  it('filters the inbox and opens a case from it', async () => {
    at('/')
    await userEvent.click(screen.getByRole('button', { name: /^With a person/ }))
    const list = screen.getByRole('listbox')
    expect(within(list).getAllByRole('option')).toHaveLength(4)
    await userEvent.click(within(list).getByText(/smoke came out/))
    const article = screen.getByRole('article')
    expect(within(article).getByRole('heading', { level: 2 })).toHaveTextContent('Ben Osei')
    expect(within(article).getByText(/A person picks this up because: possible danger to a person/)).toBeInTheDocument()
  })

  it('shows the cited help-centre section on request', async () => {
    at('/?case=6')
    const cite = screen.getByRole('button', { name: /^Source:/ })
    expect(cite).toHaveAttribute('aria-expanded', 'false')
    await userEvent.click(cite)
    expect(cite).toHaveAttribute('aria-expanded', 'true')
    expect(screen.getAllByText(/Descale every four weeks/).length).toBeGreaterThan(1)
  })
})

describe('the other pages', () => {
  it('lays out the evidence', async () => {
    at('/evidence')
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Is the sorting any good?')
    expect(screen.getAllByText('Refused by the gate')).toHaveLength(2)
    await userEvent.click(screen.getByRole('button', { name: /^fault/ }))
    expect(screen.getAllByText(/^Really fault;/).length).toBeGreaterThan(0)
    expect(screen.getAllByRole('table').length).toBeGreaterThan(2)
  })

  it('filters the help centre', async () => {
    at('/help-centre')
    expect(screen.getByRole('status')).toHaveTextContent('41 of 41 sections')
    await userEvent.type(screen.getByRole('searchbox'), 'kettle')
    expect(screen.getByRole('status')).not.toHaveTextContent('41 of 41')
  })

  it('has a not-found page', () => {
    at('/nowhere')
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Nothing here')
  })
})
