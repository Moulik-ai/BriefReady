export type Status = 'confirmed' | 'unclear' | 'missing'

export type Category =
  | 'page'
  | 'feature'
  | 'content'
  | 'date'
  | 'owner'
  | 'limit'

export interface SourceRange {
  start: number
  end: number
}

export interface Item {
  id: string
  category: Category
  label: string
  status: Status
  excluded: boolean
  approved: boolean
  source: SourceRange | null
}

export interface Question {
  id: string
  itemId: string
  /** All items whose resolution is covered by this question. */
  relatedItemIds?: string[]
  text: string
  tasksAffected: number
  deadlineRisk: number
  /** Core-engine priority metadata; absent for legacy, domain-specific questions. */
  priorityScore?: number
  priorityReason?: string
}

export interface Clause {
  text: string
  start: number
  end: number
}

export interface EngineState {
  rawText: string
  items: Item[]
  questions: Question[]
  questionOrder: string[]
}

export type BookingChoice = 'callback' | 'live' | 'other'

export interface ReplyInput {
  questionId: string
  text: string
  bookingChoice?: BookingChoice
}

export interface ProposedChange {
  questionId: string
  itemId: string
  summary: string
  approveLabel: string
  markItemApproved: boolean
  /** Approve every requirement covered by a grouped core-engine question. */
  approveItemIds?: string[]
  addItems: Omit<Item, 'id'>[]
  addQuestions: Question[]
  resolveQuestion: boolean
  replaceWithItem?: {
    itemId: string
    label: string
    category: Category
    status: Status
  }
}

export interface DerivedBrief {
  summary: string
  confirmed: Item[]
  checklist: Item[]
  excluded: Item[]
  toBeConfirmed: Item[]
  questions: Question[]
}
