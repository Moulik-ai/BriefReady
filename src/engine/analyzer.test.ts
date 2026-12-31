import { describe, expect, it } from 'vitest'
import {
  MAX_INPUT_LENGTH,
  SAMPLE_MESSAGE,
  SAMPLE_REPLIES,
  analyzeRequest,
  applyProposedChange,
  deriveBrief,
  moveQuestion,
  proposeReplyChange,
  reanalyzeWithText,
  validateInput,
} from './index'

describe('BriefReady engine', () => {
  it('analyses the football academy sample with expected statuses and question order', () => {
    const state = analyzeRequest(SAMPLE_MESSAGE)
    const brief = deriveBrief(state)

    const confirmedLabels = brief.confirmed.map((i) => i.label)
    expect(confirmedLabels).toContain('One-page academy website')
    expect(confirmedLabels).toContain('Display training schedule')
    expect(confirmedLabels).toContain('Client supplies photos')

    const unclearLabels = state.items
      .filter((i) => i.status === 'unclear')
      .map((i) => i.label)
    expect(unclearLabels).toContain('Book a trial')
    expect(unclearLabels).toContain('ASAP')

    const missingLabels = state.items
      .filter((i) => i.status === 'missing')
      .map((i) => i.label)
    expect(missingLabels).toContain('Who provides the schedule')

    // Neither booking option should be added before approval.
    const allLabels = state.items.map((i) => i.label.toLowerCase()).join(' | ')
    expect(allLabels).not.toContain('callback')
    expect(allLabels).not.toContain('email trial requests')
    expect(allLabels).not.toContain('instant')
    expect(allLabels).not.toContain('open slot')

    // Question order: booking method, launch date, schedule owner.
    expect(brief.questions.map((q) => q.id)).toEqual([
      'q-booking-method',
      'q-launch-date',
      'q-schedule-owner',
    ])
  })

  it('applies preset Reply A only after approval and adds no live calendar', () => {
    const initial = analyzeRequest(SAMPLE_MESSAGE)
    const replyA = SAMPLE_REPLIES[0]
    const proposal = proposeReplyChange(initial, {
      questionId: 'q-booking-method',
      bookingChoice: replyA.bookingChoice,
      text: replyA.text,
    })
    expect(proposal).not.toBeNull()

    // Before approval, initial state is unchanged.
    expect(deriveBrief(initial).checklist.map((i) => i.label)).not.toContain(
      'Email trial requests to the coach',
    )

    const next = applyProposedChange(initial, proposal!)
    const checklistLabels = deriveBrief(next).checklist.map((i) => i.label)
    expect(checklistLabels).toContain('Email trial requests to the coach')
    expect(checklistLabels).toContain('Coach calls parents to confirm')
    expect(checklistLabels.join(' ').toLowerCase()).not.toContain('slot')
    expect(next.questions.some((q) => q.id === 'q-slot-upkeep')).toBe(false)
    expect(next.questions.some((q) => q.id === 'q-booking-method')).toBe(false)
  })

  it('applies preset Reply B and promotes slot upkeep to the first question', () => {
    const initial = analyzeRequest(SAMPLE_MESSAGE)
    const replyB = SAMPLE_REPLIES[1]
    const proposal = proposeReplyChange(initial, {
      questionId: 'q-booking-method',
      bookingChoice: replyB.bookingChoice,
      text: replyB.text,
    })
    expect(proposal).not.toBeNull()

    const next = applyProposedChange(initial, proposal!)
    const brief = deriveBrief(next)
    const checklistLabels = brief.checklist.map((i) => i.label)
    expect(checklistLabels).toContain('Parents pick a slot; site confirms instantly')
    expect(checklistLabels).toContain('Hide each slot once booked')
    expect(brief.questions[0].id).toBe('q-slot-upkeep')
    expect(brief.questions[0].text.toLowerCase()).toContain('open slots')
  })

  it('marks negated requirements as excluded and keeps them out of the checklist', () => {
    const state = analyzeRequest('No online payments.')
    const payments = state.items.find((i) => i.label === 'Online payments')
    expect(payments).toBeDefined()
    expect(payments!.excluded).toBe(true)

    const brief = deriveBrief(state)
    expect(brief.excluded.map((i) => i.label)).toContain('Online payments')
    expect(brief.checklist.map((i) => i.label)).not.toContain('Online payments')
  })

  it('keeps contradicting launch dates unclear with a single question', () => {
    const state = analyzeRequest('Launch on 5 May. Go live on 12 May.')
    const dates = state.items.filter((i) => i.category === 'date')
    expect(dates).toHaveLength(2)
    expect(dates.every((d) => d.status === 'unclear' && !d.approved)).toBe(true)
    expect(state.questions).toHaveLength(1)
    expect(state.questions[0].text).toContain('5 May')
    expect(state.questions[0].text).toContain('12 May')
  })

  it('keeps "Book a trial." unclear without adding callback or live booking', () => {
    const state = analyzeRequest('Book a trial.')
    expect(state.items).toHaveLength(1)
    expect(state.items[0].status).toBe('unclear')
    expect(state.items[0].label).toBe('Book a trial')
    expect(state.questions).toHaveLength(1)
    expect(state.questions[0].id).toBe('q-booking-method')
    expect(deriveBrief(state).checklist).toHaveLength(0)
  })

  it('ensures every extracted source offset slices back to its matched phrase', () => {
    const text = SAMPLE_MESSAGE
    const state = analyzeRequest(text)
    const sourced = state.items.filter((i) => i.source !== null)
    expect(sourced.length).toBeGreaterThanOrEqual(4)
    for (const item of sourced) {
      const { start, end } = item.source!
      expect(start).toBeGreaterThanOrEqual(0)
      expect(end).toBeGreaterThan(start)
      expect(end).toBeLessThanOrEqual(text.length)
      const sliced = text.slice(start, end)
      expect(sliced.length).toBeGreaterThan(0)
      expect(sliced).toBe(sliced.trim())
    }
    expect(text.slice(state.items.find((i) => i.label === 'Book a trial')!.source!.start, state.items.find((i) => i.label === 'Book a trial')!.source!.end).toLowerCase()).toBe('book a trial')
    expect(text.slice(state.items.find((i) => i.label === 'ASAP')!.source!.start, state.items.find((i) => i.label === 'ASAP')!.source!.end)).toBe('ASAP')
  })

  it('treats HTML snippets as plain text with accurate offsets', () => {
    const text = '<script>alert("xss")</script> We need a one-page site. <img src=x onerror=alert(1)>'
    const state = analyzeRequest(text)
    const site = state.items.find((i) => i.label === 'One-page website')
    expect(site).toBeDefined()
    expect(text.slice(site!.source!.start, site!.source!.end)).toBe('one-page site')
  })

  it('rejects input over 4,000 characters without truncating', () => {
    const tooLong = 'a'.repeat(MAX_INPUT_LENGTH + 1)
    expect(validateInput(tooLong)).toContain('4,000')
    expect(analyzeRequest(tooLong).items).toHaveLength(0)
  })

  it('clears approval on changed items when source text is edited', () => {
    const initial = analyzeRequest(SAMPLE_MESSAGE)
    const proposal = proposeReplyChange(initial, {
      questionId: 'q-booking-method',
      bookingChoice: 'callback',
      text: SAMPLE_REPLIES[0].text,
    })
    const approved = applyProposedChange(initial, proposal!)
    expect(approved.items.find((i) => i.label === 'Book a trial')?.approved).toBe(true)

    const edited = SAMPLE_MESSAGE.replace('let parents book a trial', 'maybe let parents book a trial')
    const reanalysed = reanalyzeWithText(approved, edited)
    expect(reanalysed.items.find((i) => i.label === 'Book a trial')?.approved).toBe(false)
  })

  it('supports manual question reordering', () => {
    const initial = analyzeRequest(SAMPLE_MESSAGE)
    const moved = moveQuestion(initial, 'q-launch-date', 'up')
    expect(moved.questions[0].id).toBe('q-launch-date')
    expect(moved.questions[1].id).toBe('q-booking-method')
  })
})
