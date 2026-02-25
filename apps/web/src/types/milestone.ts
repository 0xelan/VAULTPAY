// Milestone types matching the VaultPayMilestones smart contract

export enum MilestoneStatus {
  Unpaid = 0,
  Paid = 1,
  Released = 2,
  Refunded = 3,
}

export interface Milestone {
  milestoneIndex: number
  description: string
  amount: bigint
  status: MilestoneStatus
  paidAt: bigint
  releasedAt: bigint
  payer: `0x${string}`
}

export interface MilestoneInvoice {
  id: bigint
  merchant: `0x${string}`
  totalAmount: bigint
  paidAmount: bigint
  releasedAmount: bigint
  status: number
  createdAt: bigint
  memoHash: `0x${string}`
  metadataCID: string
  milestoneCount: number
}

export function getMilestoneStatusLabel(status: MilestoneStatus): string {
  switch (status) {
    case MilestoneStatus.Unpaid:
      return 'Unpaid'
    case MilestoneStatus.Paid:
      return 'Paid'
    case MilestoneStatus.Released:
      return 'Released'
    case MilestoneStatus.Refunded:
      return 'Refunded'
    default:
      return 'Unknown'
  }
}

export function getMilestoneStatusColor(status: MilestoneStatus): string {
  switch (status) {
    case MilestoneStatus.Unpaid:
      return 'bg-zinc-500/10 text-zinc-400'
    case MilestoneStatus.Paid:
      return 'bg-yellow-500/10 text-yellow-400'
    case MilestoneStatus.Released:
      return 'bg-emerald-500/10 text-emerald-400'
    case MilestoneStatus.Refunded:
      return 'bg-red-500/10 text-red-400'
    default:
      return 'bg-zinc-500/10 text-zinc-400'
  }
}
