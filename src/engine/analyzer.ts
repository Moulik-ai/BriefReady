import rulesData from './rules.json'
import { analyzeWithCore } from './coreAdapter'
import type {
  BookingChoice,
  Category,
  Clause,
  DerivedBrief,
  EngineState,
  Item,
  ProposedChange,
  Question,
  ReplyInput,
  Status,
} from './types'

interface PatternRule {
  id: string
  category: Category
  regex: string
  label: string
  topic: string
  priority: number
  forceUnclear?: boolean
  decisionGroup?: string
  valueGroup?: number
  satisfies?: string
}

interface ChecklistRule {
  id: string
  category: Category
  label: string
  relevantTopics: string[]
}

interface Weight {
  tasksAffected: number
  deadlineRisk: number
}

interface SampleReply {
  id: string
  label: string
  bookingChoice: BookingChoice
  text: string
}

interface RulesConfig {
  maxLength: number
  sampleMessage: string
  sampleReplies: SampleReply[]
  clauseSeparators: string[]
  negationWords: string[]
  tentativeWords: string[]
  vagueWords: string[]
  patterns: PatternRule[]
  checklist: ChecklistRule[]
  questionTemplates: Record<string, string>
  weights: Record<string, Weight>
  bookingOptions: Record<
    'callback' | 'live',
    {
      summary: string
      defaultItems: { category: Category; label: string }[]
      triggersSlotUpkeep: boolean
    }
  >
}

const RULES = rulesData as RulesConfig

export const MAX_INPUT_LENGTH = RULES.maxLength
export const SAMPLE_MESSAGE = RULES.sampleMessage
export const SAMPLE_REPLIES = RULES.sampleReplies

const NEGATION_REGEXES = RULES.negationWords.map((p) => new RegExp(p, 'i'))
const TENTATIVE_REGEXES = RULES.tentativeWords.map((p) => new RegExp(p, 'i'))
const VAGUE_REGEXES = RULES.vagueWords.map((p) => new RegExp(p, 'i'))
const CLAUSE_SPLIT_REGEX = new RegExp(RULES.clauseSeparators.join('|'), 'gi')

interface ExtractedCandidate {
  rule: PatternRule
  clause: Clause
  start: number
  end: number
  label: string
  value: string
  status: Status
  excluded: boolean
}

export function validateInput(text: string): string | null {
  if (!text.trim()) {
    return 'Paste a client message before reviewing.'
  }
  if (text.length > MAX_INPUT_LENGTH) {
    return `This message is ${text.length.toLocaleString()} characters. BriefReady accepts up to ${MAX_INPUT_LENGTH.toLocaleString()} characters—shorten the message rather than truncating it.`
  }
  return null
}

/** Split text into clauses while preserving exact character offsets into the original string. */
export function splitClauses(text: string): Clause[] {
  const clauses: Clause[] = []
  const sentenceRegex = /[^.!?;\n]+/g
  let sentenceMatch: RegExpExecArray | null

  while ((sentenceMatch = sentenceRegex.exec(text)) !== null) {
    const sentence = sentenceMatch[0]
    const sentenceOffset = sentenceMatch.index
    let cursor = 0

    CLAUSE_SPLIT_REGEX.lastIndex = 0
    let sepMatch: RegExpExecArray | null
    while ((sepMatch = CLAUSE_SPLIT_REGEX.exec(sentence)) !== null) {
      pushTrimmedClause(clauses, sentence, sentenceOffset, cursor, sepMatch.index)
      cursor = sepMatch.index + sepMatch[0].length
    }
    pushTrimmedClause(clauses, sentence, sentenceOffset, cursor, sentence.length)
  }

  return clauses
}

function pushTrimmedClause(
  target: Clause[],
  sentence: string,
  sentenceOffset: number,
  from: number,
  to: number,
): void {
  const slice = sentence.slice(from, to)
  const trimmed = slice.trim()
  if (!trimmed) return
  const leading = slice.length - slice.trimStart().length
  const start = sentenceOffset + from + leading
  target.push({ text: trimmed, start, end: start + trimmed.length })
}

function formatLabel(template: string, match: RegExpExecArray): string {
  return template.replace(/\$(\d+|&)/g, (_, key: string) =>
    key === '&' ? match[0] : (match[Number(key)] ?? ''),
  )
}

function normalizeValue(value: string): string {
  return value.trim().toLowerCase().replace(/\s+/g, ' ')
}

function classifyClause(clauseText: string, forceUnclear: boolean): {
  status: Status
  excluded: boolean
} {
  const excluded = NEGATION_REGEXES.some((re) => re.test(clauseText))
  if (excluded) {
    return { status: 'confirmed', excluded: true }
  }
  const uncertain =
    forceUnclear ||
    TENTATIVE_REGEXES.some((re) => re.test(clauseText)) ||
    VAGUE_REGEXES.some((re) => re.test(clauseText))
  return { status: uncertain ? 'unclear' : 'confirmed', excluded: false }
}

function extractCandidates(clauses: Clause[]): ExtractedCandidate[] {
  const raw: ExtractedCandidate[] = []

  for (const clause of clauses) {
    for (const rule of RULES.patterns) {
      const re = new RegExp(rule.regex, 'gi')
      let match: RegExpExecArray | null
      while ((match = re.exec(clause.text)) !== null) {
        if (!match[0]) continue
        const trimmed = match[0].trim()
        const leading = match[0].length - match[0].trimStart().length
        const start = clause.start + match.index + leading
        const end = start + trimmed.length
        const { status, excluded } = classifyClause(clause.text, Boolean(rule.forceUnclear))
        const captured =
          rule.valueGroup !== undefined ? (match[rule.valueGroup] ?? trimmed) : trimmed
        raw.push({
          rule,
          clause,
          start,
          end,
          label: formatLabel(rule.label, match).trim(),
          value: normalizeValue(captured),
          status,
          excluded,
        })
      }
    }
  }

  // Prefer higher-priority, then longer, then earlier matches when ranges overlap.
  raw.sort((a, b) => {
    if (b.rule.priority !== a.rule.priority) return b.rule.priority - a.rule.priority
    const lenDiff = b.end - b.start - (a.end - a.start)
    if (lenDiff !== 0) return lenDiff
    return a.start - b.start
  })

  const accepted: ExtractedCandidate[] = []
  for (const candidate of raw) {
    const overlaps = accepted.some(
      (existing) => candidate.start < existing.end && candidate.end > existing.start,
    )
    if (!overlaps) {
      accepted.push(candidate)
    }
  }

  accepted.sort((a, b) => a.start - b.start)
  return accepted
}

function sortQuestions(questions: Question[], manualOrder: string[] = []): Question[] {
  const orderMap = new Map(manualOrder.map((id, idx) => [id, idx]))
  return [...questions].sort((a, b) => {
    const ai = orderMap.get(a.id)
    const bi = orderMap.get(b.id)
    if (ai !== undefined && bi !== undefined) return ai - bi
    if (a.priorityScore !== undefined && b.priorityScore !== undefined && a.priorityScore !== b.priorityScore) {
      return b.priorityScore - a.priorityScore
    }
    if (b.tasksAffected !== a.tasksAffected) return b.tasksAffected - a.tasksAffected
    if (b.deadlineRisk !== a.deadlineRisk) return b.deadlineRisk - a.deadlineRisk
    return a.id.localeCompare(b.id)
  })
}

function getWeight(key: string): Weight {
  return RULES.weights[key] ?? RULES.weights['default-unclear']
}

function questionKeyForItem(item: Item, metaById: Map<string, string>): string {
  const metaKey = metaById.get(item.id)
  if (metaKey) return metaKey
  if (item.id.startsWith('missing-')) return item.id.slice('missing-'.length)
  if (item.id.startsWith('slot-upkeep')) return 'slot-upkeep'
  const lower = item.label.toLowerCase()
  if (lower.includes('book') || lower.includes('trial')) return 'booking-method'
  if (lower.includes('open slot')) return 'slot-upkeep'
  if (lower.includes('schedule')) return 'schedule-owner'
  if (lower.includes('photo')) return 'photo-supplier'
  if (lower.includes('asap') || lower.includes('launch') || lower.includes('go live')) {
    return 'launch-date'
  }
  return item.status === 'missing' ? 'default-missing' : 'default-unclear'
}

export function analyzeWebsiteRequest(rawText: string): EngineState {
  if (!rawText.trim() || rawText.length > MAX_INPUT_LENGTH) {
    return { rawText, items: [], questions: [], questionOrder: [] }
  }

  const clauses = splitClauses(rawText)
  const candidates = extractCandidates(clauses)

  const items: Item[] = []
  const itemTopic = new Map<string, string>()
  const itemDecisionGroup = new Map<string, string>()
  const itemValue = new Map<string, string>()
  const itemSatisfies = new Set<string>()
  const activeTopics = new Set<string>()
  const candidateCounts = new Map<string, number>()

  for (const c of candidates) {
    const count = (candidateCounts.get(c.rule.id) ?? 0) + 1
    candidateCounts.set(c.rule.id, count)
    const id = count === 1 ? `item-${c.rule.id}` : `item-${c.rule.id}-${count}`
    items.push({
      id,
      category: c.rule.category,
      label: c.label,
      status: c.status,
      excluded: c.excluded,
      approved: false,
      source: { start: c.start, end: c.end },
    })
    itemTopic.set(id, c.rule.topic)
    itemValue.set(id, c.value)
    if (c.rule.decisionGroup && !c.excluded) {
      itemDecisionGroup.set(id, c.rule.decisionGroup)
    }
    if (!c.excluded) {
      activeTopics.add(c.rule.topic)
      if (c.rule.satisfies) {
        itemSatisfies.add(c.rule.satisfies)
      }
    }
  }

  // Contradiction detection: two distinct non-excluded values in the same decision group.
  const groups = new Map<string, Item[]>()
  for (const item of items) {
    const group = itemDecisionGroup.get(item.id)
    if (!group) continue
    const list = groups.get(group) ?? []
    list.push(item)
    groups.set(group, list)
  }

  const conflictQuestions: Question[] = []
  const handledByConflict = new Set<string>()

  for (const [group, groupItems] of groups.entries()) {
    const distinctValues = new Map<string, string>()
    for (const gi of groupItems) {
      const val = itemValue.get(gi.id) ?? gi.label
      if (!distinctValues.has(val)) {
        distinctValues.set(val, gi.label.replace(/^(?:launch|go live|ready|live|deliver(?:ed)?|due|deadline)\s+(?:on|by|before)\s+/i, ''))
      }
    }
    if (distinctValues.size > 1) {
      for (const gi of groupItems) {
        gi.status = 'unclear'
        gi.approved = false
        handledByConflict.add(gi.id)
      }
      const valuesText = Array.from(distinctValues.values()).join(' and ')
      const template =
        RULES.questionTemplates[`${group}-conflict`] ??
        RULES.questionTemplates['generic-conflict']
      const weight = getWeight(group === 'launch-date' ? 'launch-date' : 'conflict')
      conflictQuestions.push({
        id: `q-conflict-${group}`,
        itemId: groupItems[0].id,
        text: template.replace('$values', valuesText),
        tasksAffected: weight.tasksAffected,
        deadlineRisk: weight.deadlineRisk,
      })
    }
  }

  // Missing information check against the website checklist (only where relevant).
  for (const check of RULES.checklist) {
    const isRelevant = check.relevantTopics.some((t) => activeTopics.has(t))
    if (!isRelevant || itemSatisfies.has(check.id)) continue
    const alreadyPresent = items.some(
      (item) =>
        !item.excluded &&
        (itemTopic.get(item.id) === check.id ||
          (check.id === 'booking-method' && itemTopic.get(item.id) === 'booking')),
    )
    if (alreadyPresent) continue
    const id = `missing-${check.id}`
    items.push({
      id,
      category: check.category,
      label: check.label,
      status: 'missing',
      excluded: false,
      approved: false,
      source: null,
    })
    itemTopic.set(id, check.id)
  }

  // Build questions for unresolved items not already covered by a conflict question.
  const metaKeyById = new Map<string, string>()
  for (const item of items) {
    const topic = itemTopic.get(item.id)
    if (topic === 'booking') metaKeyById.set(item.id, 'booking-method')
    else if (topic === 'launch-date') metaKeyById.set(item.id, 'launch-date')
    else if (topic === 'schedule-owner') metaKeyById.set(item.id, 'schedule-owner')
    else if (topic === 'photo-supplier') metaKeyById.set(item.id, 'photo-supplier')
    else if (topic === 'slot-upkeep') metaKeyById.set(item.id, 'slot-upkeep')
  }

  const questions: Question[] = [...conflictQuestions]
  const seenKeys = new Set<string>(
    Array.from(handledByConflict).map((id) => questionKeyForItem(items.find((i) => i.id === id)!, metaKeyById)),
  )

  for (const item of items) {
    if (item.excluded || item.status === 'confirmed' || item.approved) continue
    if (handledByConflict.has(item.id)) continue
    const key = questionKeyForItem(item, metaKeyById)
    const dedupeKey = key.startsWith('default-') ? `${key}-${item.id}` : key
    if (seenKeys.has(dedupeKey)) continue
    seenKeys.add(dedupeKey)

    const template =
      RULES.questionTemplates[key] ??
      (item.status === 'missing'
        ? RULES.questionTemplates['generic-missing']
        : RULES.questionTemplates['generic-unclear'])
    const weight = getWeight(key)
    questions.push({
      id: `q-${dedupeKey}`,
      itemId: item.id,
      text: template.replace('$label', item.label),
      tasksAffected: weight.tasksAffected,
      deadlineRisk: weight.deadlineRisk,
    })
  }

  const sorted = sortQuestions(questions)
  return {
    rawText,
    items,
    questions: sorted,
    questionOrder: [],
  }
}

/**
 * Public entry point used by the React UI. Most projects go through the shared
 * core engine. The legacy rules path remains for the academy's bespoke booking
 * flow and a small set of compatibility cases not yet handled consistently by
 * the shared extractor (literal HTML and standalone exclusion-only requests).
 */
export function analyzeRequest(rawText: string): EngineState {
  if (!rawText.trim() || rawText.length > MAX_INPUT_LENGTH) {
    return { rawText, items: [], questions: [], questionOrder: [] }
  }

  // Keep the legacy rules path for a small set of inputs whose behaviour is
  // already part of the UI contract but is not yet matched consistently by
  // the shared core extractor: the academy booking flow, literal HTML snippets
  // (where source offsets must refer to the original text), and standalone
  // exclusion-only statements such as "No online payments.".
  const needsLegacyWorkflow =
    /\bfootball\s+academy\b|\btraining\s+schedule\b|\bbook\s+(?:a\s+)?trial\b/i.test(rawText) ||
    /<\/?[a-z][^>]*>/i.test(rawText) ||
    /^(?:no|without|do not|don't|does not|doesn't|must not|mustn't|should not|shouldn't|not required)\b[\s\S]*$/i.test(rawText.trim())

  return needsLegacyWorkflow
    ? analyzeWebsiteRequest(rawText)
    : analyzeWithCore(rawText)
}

function getClauseContext(text: string, source: { start: number; end: number } | null): string {
  if (!source) return ''
  const clauses = splitClauses(text)
  const found = clauses.find((c) => source.start >= c.start && source.end <= c.end)
  return found ? found.text : text.slice(source.start, source.end)
}

/** Re-analyse edited source text while preserving approvals only on unchanged items. */
export function reanalyzeWithText(prev: EngineState, nextText: string): EngineState {
  const fresh = analyzeRequest(nextText)
  if (!prev.items.length) return fresh

  const approvedPrev = prev.items.filter((i) => i.approved && i.source !== null)
  const items = fresh.items.map((item) => {
    if (!item.source) return item
    const nextSlice = nextText.slice(item.source.start, item.source.end)
    const nextClause = getClauseContext(nextText, item.source)
    const match = approvedPrev.find((old) => {
      if (!old.source) return false
      const oldSlice = prev.rawText.slice(old.source.start, old.source.end)
      const oldClause = getClauseContext(prev.rawText, old.source)
      return old.category === item.category && oldSlice === nextSlice && oldClause === nextClause
    })
    return match ? { ...item, approved: true } : item
  })

  const approvedIds = new Set(items.filter((i) => i.approved).map((i) => i.id))
  const questions = fresh.questions.flatMap((question) => {
    const remainingIds = (question.relatedItemIds ?? [question.itemId])
      .filter((id) => !approvedIds.has(id))
    if (remainingIds.length === 0) return []
    if (remainingIds.length === (question.relatedItemIds ?? [question.itemId]).length) {
      return [question]
    }
    return [{
      ...question,
      itemId: remainingIds[0],
      relatedItemIds: remainingIds,
      tasksAffected: remainingIds.length,
    }]
  })

  return {
    rawText: nextText,
    items,
    questions,
    questionOrder: [],
  }
}

export function updateItem(
  state: EngineState,
  itemId: string,
  patch: Partial<Pick<Item, 'label' | 'category' | 'status' | 'excluded' | 'approved'>>,
): EngineState {
  const items = state.items.map((item) =>
    item.id === itemId ? { ...item, ...patch } : item,
  )
  const updated = items.find((i) => i.id === itemId)
  if (!updated) return state

  let questions = state.questions
  if (patch.status !== undefined || patch.excluded !== undefined || patch.approved !== undefined) {
    if (updated.excluded || updated.status === 'confirmed' || updated.approved) {
      questions = questions.flatMap((question) => {
        const relatedIds = question.relatedItemIds ?? [question.itemId]
        if (!relatedIds.includes(itemId)) return [question]
        const remainingIds = relatedIds.filter((id) => id !== itemId)
        if (remainingIds.length === 0) return []
        return [{
          ...question,
          itemId: remainingIds[0],
          relatedItemIds: remainingIds,
          tasksAffected: remainingIds.length,
        }]
      })
    } else if (!questions.some((q) => (q.relatedItemIds ?? [q.itemId]).includes(itemId))) {
      const key = questionKeyForItem(updated, new Map())
      const weight = getWeight(key)
      const template =
        RULES.questionTemplates[key] ??
        (updated.status === 'missing'
          ? RULES.questionTemplates['generic-missing']
          : RULES.questionTemplates['generic-unclear'])
      questions = sortQuestions(
        [
          ...questions,
          {
            id: `q-${updated.id}`,
            itemId: updated.id,
            text: template.replace('$label', updated.label),
            tasksAffected: weight.tasksAffected,
            deadlineRisk: weight.deadlineRisk,
          },
        ],
        state.questionOrder,
      )
    }
  }

  return { ...state, items, questions }
}

export function addManualItem(
  state: EngineState,
  input: {
    start: number
    end: number
    category: Category
    status: Status
    label?: string
  },
): EngineState {
  const { start, end, category, status } = input
  if (start < 0 || end <= start || end > state.rawText.length) {
    return state
  }
  const selected = state.rawText.slice(start, end).trim()
  if (!selected) return state
  const rawSlice = state.rawText.slice(start, end)
  const leading = rawSlice.length - rawSlice.trimStart().length
  const adjStart = start + leading
  const adjEnd = adjStart + selected.length
  const id = `manual-${adjStart}-${adjEnd}-${state.items.length + 1}`
  const label = (input.label?.trim() || selected)

  const newItem: Item = {
    id,
    category,
    label,
    status,
    excluded: false,
    approved: false,
    source: { start: adjStart, end: adjEnd },
  }

  const items = [...state.items, newItem].sort((a, b) => {
    if (a.source && b.source) return a.source.start - b.source.start
    if (a.source) return -1
    if (b.source) return 1
    return 0
  })

  let questions = state.questions
  if (status !== 'confirmed') {
    const key = questionKeyForItem(newItem, new Map())
    const weight = getWeight(key)
    const template =
      RULES.questionTemplates[key] ??
      (status === 'missing'
        ? RULES.questionTemplates['generic-missing']
        : RULES.questionTemplates['generic-unclear'])
    questions = sortQuestions(
      [
        ...questions,
        {
          id: `q-${id}`,
          itemId: id,
          text: template.replace('$label', label),
          tasksAffected: weight.tasksAffected,
          deadlineRisk: weight.deadlineRisk,
        },
      ],
      state.questionOrder,
    )
  }

  return { ...state, items, questions }
}

export function moveQuestion(
  state: EngineState,
  questionId: string,
  direction: 'up' | 'down',
): EngineState {
  const ordered = sortQuestions(state.questions, state.questionOrder)
  const idx = ordered.findIndex((q) => q.id === questionId)
  if (idx === -1) return state
  const targetIdx = direction === 'up' ? idx - 1 : idx + 1
  if (targetIdx < 0 || targetIdx >= ordered.length) return state
  const ids = ordered.map((q) => q.id)
  ;[ids[idx], ids[targetIdx]] = [ids[targetIdx], ids[idx]]
  return {
    ...state,
    questions: sortQuestions(state.questions, ids),
    questionOrder: ids,
  }
}

export function isBookingQuestion(question: Question): boolean {
  return (
    question.id === 'q-booking-method' ||
    question.itemId.toLowerCase().includes('book') ||
    /\b(book|booking|appointment|reservation|reserve|trial)\b/i.test(question.text)
  )
}

export function proposeReplyChange(
  state: EngineState,
  input: ReplyInput,
): ProposedChange | null {
  const question = state.questions.find((q) => q.id === input.questionId)
  if (!question) return null
  const item = state.items.find((i) => i.id === question.itemId)
  const trimmed = input.text.trim()

  if (isBookingQuestion(question)) {
    const choice = input.bookingChoice ?? 'other'
    if (choice === 'callback') {
      const cfg = RULES.bookingOptions.callback
      return {
        questionId: question.id,
        itemId: question.itemId,
        summary: cfg.summary,
        approveLabel: 'Approve callback form',
        markItemApproved: true,
        approveItemIds: question.relatedItemIds ?? [question.itemId],
        resolveQuestion: true,
        addItems: cfg.defaultItems.map((d) => ({
          category: d.category,
          label: d.label,
          status: 'confirmed',
          excluded: false,
          approved: true,
          source: null,
        })),
        addQuestions: [],
      }
    }

    if (choice === 'live') {
      const cfg = RULES.bookingOptions.live
      const upkeepId = 'slot-upkeep'
      const upkeepWeight = getWeight('slot-upkeep')
      const alreadyHasUpkeep = state.items.some((i) => i.id === upkeepId)
      return {
        questionId: question.id,
        itemId: question.itemId,
        summary: cfg.summary,
        approveLabel: 'Approve live booking',
        markItemApproved: true,
        approveItemIds: question.relatedItemIds ?? [question.itemId],
        resolveQuestion: true,
        addItems: [
          ...cfg.defaultItems.map((d) => ({
            category: d.category,
            label: d.label,
            status: 'confirmed' as Status,
            excluded: false,
            approved: true,
            source: null,
          })),
          ...(alreadyHasUpkeep
            ? []
            : [
                {
                  category: 'owner' as Category,
                  label: 'Who keeps the open slots up to date',
                  status: 'missing' as Status,
                  excluded: false,
                  approved: false,
                  source: null,
                },
              ]),
        ],
        addQuestions: alreadyHasUpkeep
          ? []
          : [
              {
                id: 'q-slot-upkeep',
                itemId: upkeepId,
                text: RULES.questionTemplates['slot-upkeep'],
                tasksAffected: upkeepWeight.tasksAffected,
                deadlineRisk: upkeepWeight.deadlineRisk,
              },
            ],
      }
    }

    if (!trimmed) return null
    return {
      questionId: question.id,
      itemId: question.itemId,
      summary: `Record booking answer: "${trimmed}".`,
      approveLabel: 'Approve booking answer',
      markItemApproved: true,
      approveItemIds: question.relatedItemIds ?? [question.itemId],
      resolveQuestion: true,
      addItems: [
        {
          category: 'feature',
          label: trimmed,
          status: 'confirmed',
          excluded: false,
          approved: true,
          source: null,
        },
      ],
      addQuestions: [],
    }
  }

  if (!trimmed) return null

  const isConflict = question.id.startsWith('q-conflict-')
  const relatedItemIds = question.relatedItemIds ?? [question.itemId]
  const isGroupedCoreQuestion = relatedItemIds.length > 1
  const label = isConflict ? trimmed : item ? `${item.label}: ${trimmed}` : trimmed
  return {
    questionId: question.id,
    itemId: question.itemId,
    summary: isConflict
      ? `Resolve conflict with client reply: "${trimmed}".`
      : isGroupedCoreQuestion
        ? `Approve the client's answer for ${relatedItemIds.length} related requirements: "${trimmed}".`
        : item
          ? `Confirm "${item.label}" with client reply: "${trimmed}".`
          : `Add confirmed detail: "${trimmed}".`,
    approveLabel: 'Approve change',
    markItemApproved: Boolean(item),
    approveItemIds: relatedItemIds,
    resolveQuestion: true,
    addItems: [],
    addQuestions: [],
    replaceWithItem: item && !isGroupedCoreQuestion
      ? {
          itemId: item.id,
          label,
          category: item.category,
          status: 'confirmed',
        }
      : undefined,
  }
}

export function applyProposedChange(
  state: EngineState,
  proposal: ProposedChange,
): EngineState {
  const approvedIds = new Set(proposal.approveItemIds ?? [])
  if (proposal.markItemApproved) approvedIds.add(proposal.itemId)

  let items = state.items.map((item) => {
    if (proposal.replaceWithItem && item.id === proposal.replaceWithItem.itemId) {
      return {
        ...item,
        label: proposal.replaceWithItem.label,
        status: proposal.replaceWithItem.status,
        approved: true,
      }
    }
    if (approvedIds.has(item.id)) {
      return { ...item, status: 'confirmed' as const, approved: true }
    }
    return item
  })

  // If this was a conflict question (e.g., two launch dates), also approve the sibling date items?
  // Only mark conflict sibling items excluded/approved if explicitly resolved; clear them from To be confirmed
  // by keeping the approved decision label visible.
  if (proposal.questionId.startsWith('q-conflict-')) {
    const group = proposal.questionId.slice('q-conflict-'.length)
    if (group === 'launch-date') {
      items = items.map((item) => {
        if (item.category === 'date' && item.id !== proposal.itemId) {
          return { ...item, excluded: true, approved: false }
        }
        return item
      })
    }
  }

  const newItems: Item[] = proposal.addItems.map((draft, idx) => {
    const isSlotUpkeep = draft.label === 'Who keeps the open slots up to date'
    const id = isSlotUpkeep
      ? 'slot-upkeep'
      : `reply-${proposal.questionId}-${idx + 1}-${items.length + 1}`
    return { id, ...draft }
  })

  const mergedItems = [...items, ...newItems]
  const remainingQuestions = proposal.resolveQuestion
    ? state.questions.filter((q) => q.id !== proposal.questionId)
    : state.questions
  const mergedQuestions = sortQuestions([
    ...remainingQuestions,
    ...proposal.addQuestions.filter((nq) => !remainingQuestions.some((eq) => eq.id === nq.id)),
  ])

  return {
    ...state,
    items: mergedItems,
    questions: mergedQuestions,
    questionOrder: proposal.addQuestions.length > 0 ? [] : state.questionOrder,
  }
}

export function deriveBrief(state: EngineState): DerivedBrief {
  const confirmed = state.items.filter(
    (item) => !item.excluded && (item.status === 'confirmed' || item.approved),
  )
  const excluded = state.items.filter((item) => item.excluded)
  const toBeConfirmed = state.items.filter(
    (item) => !item.excluded && item.status !== 'confirmed' && !item.approved,
  )
  const questions = sortQuestions(state.questions, state.questionOrder)

  const summaryParts: string[] = []
  if (confirmed.length > 0) {
    summaryParts.push(
      `Confirmed scope (${confirmed.length}): ${confirmed.map((i) => i.label).join('; ')}.`,
    )
  }
  if (excluded.length > 0) {
    summaryParts.push(`Excluded: ${excluded.map((i) => i.label).join('; ')}.`)
  }
  if (toBeConfirmed.length > 0) {
    summaryParts.push(
      `${toBeConfirmed.length} item${toBeConfirmed.length === 1 ? '' : 's'} still to be confirmed before quoting.`,
    )
  }

  return {
    summary: summaryParts.join(' '),
    confirmed,
    checklist: confirmed,
    excluded,
    toBeConfirmed,
    questions,
  }
}

export function formatBriefText(derived: DerivedBrief): string {
  const lines: string[] = ['Project brief', '']
  if (derived.summary) {
    lines.push(derived.summary, '')
  }
  if (derived.confirmed.length > 0) {
    lines.push('Confirmed scope:')
    for (const item of derived.confirmed) {
      lines.push(`- ${item.label}`)
    }
    lines.push('')
  }
  if (derived.excluded.length > 0) {
    lines.push('Excluded:')
    for (const item of derived.excluded) {
      lines.push(`- ${item.label}`)
    }
    lines.push('')
  }
  if (derived.toBeConfirmed.length > 0) {
    lines.push('To be confirmed:')
    for (const item of derived.toBeConfirmed) {
      lines.push(`- ${item.label} (${item.status})`)
    }
  }
  return lines.join('\n').trim()
}

export function formatChecklistText(
  derived: DerivedBrief,
  checkedIds: ReadonlySet<string> = new Set(),
): string {
  if (derived.checklist.length === 0) return 'No confirmed checklist items yet.'
  return derived.checklist
    .map((item) => `[${checkedIds.has(item.id) ? 'x' : ' '}] ${item.label}`)
    .join('\n')
}
