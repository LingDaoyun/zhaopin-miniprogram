export interface SquareRequestState {
  begin(): number
  invalidate(): void
  isCurrent(ticket: number): boolean
}

export function createSquareRequestState(): SquareRequestState {
  let sequence = 0

  return {
    begin() {
      sequence += 1
      return sequence
    },
    invalidate() {
      sequence += 1
    },
    isCurrent(ticket) {
      return sequence === ticket
    }
  }
}
