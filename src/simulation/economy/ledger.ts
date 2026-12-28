import { historyLimit } from '../../config/economy'
import type { SaveSnapshot, Transaction } from '../../models'

type Entry = Pick<Transaction, 'type' | 'deltaCoins' | 'description' | 'relatedId'>
// A positive credit needs a stable payment key, independent of the rolling receipt list.
export function post(state: SaveSnapshot, entry: Entry): Transaction | null {
  const { ledger, restaurant, tick } = state
  const { type, deltaCoins, relatedId, description } = entry
  const sale = type === 'sale'
  const key = 'payment/' + relatedId
  const balance = restaurant.coins + deltaCoins
  const earned = ledger.earned + Math.max(0, deltaCoins)
  const spent = ledger.spent + Math.max(0, -deltaCoins)
  if (
    ![deltaCoins, balance, earned, spent, ledger.sequence + 1].every(Number.isSafeInteger) ||
    balance < 0 ||
    !relatedId ||
    !description ||
    !deltaCoins ||
    sale !== deltaCoins > 0 ||
    (sale && Object.hasOwn(ledger.paid, key))
  )
    return null
  const tx: Transaction = {
    ...entry,
    id: restaurant.id + '/tx/' + ++ledger.sequence,
    restaurantId: restaurant.id,
    tick,
  }
  if (sale) ledger.paid[key] = true
  restaurant.coins = balance
  ledger.earned = earned
  ledger.spent = spent
  ledger.history.push(tx)
  if (ledger.history.length > historyLimit) ledger.history.shift()
  return tx
}
