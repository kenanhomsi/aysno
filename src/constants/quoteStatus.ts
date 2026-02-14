export const QUOTE_STATUS = {
  DRAFT: 'draft',
  SENT: 'sent',
  PENDING_APPROVAL: 'pending_approval',
  CHANGES_REQUESTED: 'changes_requested',
  APPROVED: 'approved',
  REJECTED: 'rejected',
  WON: 'won',
  LOST: 'lost',
} as const;

export type QuoteStatus = typeof QUOTE_STATUS[keyof typeof QUOTE_STATUS];
