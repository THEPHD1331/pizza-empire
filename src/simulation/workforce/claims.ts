import type { GameView } from '../../models'

export function claimed(view: GameView, resource: string, except?: string) {
  return view.workforce.tasks.some((t) =>
    t.id !== except && (t.state === 'RESERVED' || t.state === 'IN_PROGRESS') &&
    t.resources.includes(resource))
}

export const shelfClaim = (counterId: string) => counterId + '/shelf-space'
