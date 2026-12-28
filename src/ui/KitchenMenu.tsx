import { useEffect, useRef, useState } from 'react'
import { X, CircleDollarSign, ArrowUpCircle } from 'lucide-react'
import type { Hud } from '../store/hud'
import type { Management } from '../simulation/economy/management'
import type { WorkforceCommand } from '../simulation/workforce/management'
import type { BuildCommand } from '../simulation/construction'
import { upgrades, ovenTimeFactors, type UpgradeId } from '../config/player'
import { tickMs } from '../simulation/core/clock'

const tabs = ['Build', 'Upgrades', 'Staff', 'Ledger'] as const
export type MenuTab = (typeof tabs)[number]
const seconds = (ticks: number) => Number(((ticks * tickMs) / 1000).toFixed(2)) + 's'
function stat(key: UpgradeId, n: number) {
  const def = upgrades[key],
    value = def.values[n]!
  if (key === 'interaction') return seconds(value) + ' cooldown'
  if (key === 'oven')
    return n === 0
      ? '1 slot, standard time'
      : value + ' slots, ' + Math.round((1 - ovenTimeFactors[n]!) * 100) + '% less time'
  return value + ' ' + def.unit
}

export function Machinery({ hud }: { hud: Hud }) {
  return (
    <>
      {hud.machines.map((m) => {
        if (!m.jobs.length && !m.ready && !m.inputs) return null
        const name = m.kind === 'prep' ? 'Prep' : 'Oven'
        return (
          <div className="machine" key={m.kind}>
            <b>
              {name} {m.jobs.length}/{m.slots}
            </b>
            {m.status === 'OUTPUT_FULL'
              ? ' / Shelf full, collect first'
              : m.ready
                ? ' / Ready ' + m.ready + '/' + m.capacity
                : ''}
            {m.jobs.map((j) => (
              <div key={j.serial}>
                <progress
                  aria-label={name + ' progress'}
                  value={Math.min(j.due, hud.tick) - j.started}
                  max={j.due - j.started}
                />
                <span>{hud.tick >= j.due ? 'Held' : seconds(j.due - hud.tick)}</span>
              </div>
            ))}
          </div>
        )
      })}
    </>
  )
}

export function KitchenMenu({
  hud,
  dispatch,
  initial,
  onClose,
}: {
  hud: Hud
  dispatch: (command: Management | WorkforceCommand | BuildCommand) => boolean
  initial: MenuTab
  onClose: () => void
}) {
  const ref = useRef<HTMLDialogElement>(null)
  const [tab, setTab] = useState<MenuTab>(initial)
  const [changed, setChanged] = useState(false)
  const [dismissId, setDismissId] = useState<string | null>(null)
  const [col, setCol] = useState(8)
  const [row, setRow] = useState(8)
  const [tableId, setTableId] = useState('')
  useEffect(() => {
    const dialog = ref.current!
    dialog.showModal()
    return () => dialog.close()
  }, [])
  const send = (command: Management | WorkforceCommand | BuildCommand) => {
    setChanged(true)
    dispatch(command)
  }
  const ovenLevel = hud.upgrades.find((u) => u.id === 'oven')!.level
  return (
    <dialog className="management" ref={ref} onCancel={onClose} aria-label="Kitchen management">
      <div className="menu-heading">
        <h2>{hud.restaurantName}</h2>
        <strong>
          <CircleDollarSign size={20} />
          {hud.coins}
        </strong>
        <button aria-label="Close menu" onClick={onClose}>
          <X />
        </button>
      </div>
      <nav>
        {tabs.map((t) => (
          <button
            key={t}
            aria-pressed={tab === t}
            onClick={() => {
              setChanged(false)
              setTab(t)
            }}
          >
            {t}
          </button>
        ))}
      </nav>
      {changed && hud.feedback && (
        <div className={'receipt ' + (hud.feedback.success ? 'paid' : '')} role="status">
          {hud.feedback.message}
        </div>
      )}
      <div className="menu-body" key={tab}>
        {tab === 'Build' && (
          <>
            <p>Expand the restaurant to add more dining tables. Oven upgrades increase production capacity.</p>
            <div className="entry">
              <div><b>Automation · Level {hud.construction.automationLevel + 1}</b>
                <small>Speeds up staff movement and pizza prep.</small></div>
              <button disabled={hud.construction.automationLevel >= hud.construction.automationCosts.length ||
                hud.coins < (hud.construction.automationCosts[hud.construction.automationLevel] ?? Infinity)}
                onClick={() => send({ type: 'automate', revision: hud.construction.revision })}>
                {hud.construction.automationCosts[hud.construction.automationLevel] ?? 'Max'}
              </button>
            </div>
            {!hud.construction.expanded ? (
              <div className="entry">
                <div><b>Restaurant expansion</b><small>8 × 8 to 10 × 10 · Requires {hud.construction.expansionOrders} paid orders</small></div>
                <button disabled={!hud.construction.unlocked || hud.coins < hud.construction.expansionCost}
                  onClick={() => send({ type: 'expand', revision: hud.construction.revision })}>
                  Expand · {hud.construction.expansionCost}
                </button>
              </div>
            ) : <>
              <div className="entry">
                <div><b>Dining table</b><small>4 seats · {hud.construction.tables.length} purchased</small></div>
                <button disabled={hud.coins < hud.construction.tableCost}
                  onClick={() => send({ type: 'placeTable', tile: { col, row }, revision: hud.construction.revision })}>
                  Place · {hud.construction.tableCost}
                </button>
              </div>
              <div className="staff-controls">
                <label>Column<select value={col} onChange={(e) => setCol(Number(e.target.value))}>
                  {Array.from({ length: hud.construction.size }, (_, i) => <option key={i} value={i}>{i}</option>)}
                </select></label>
                <label>Row<select value={row} onChange={(e) => setRow(Number(e.target.value))}>
                  {Array.from({ length: hud.construction.size }, (_, i) => <option key={i} value={i}>{i}</option>)}
                </select></label>
                <label>Table to move<select value={tableId} onChange={(e) => setTableId(e.target.value)}>
                  <option value="">Select table</option>
                  {hud.construction.tables.map((t) => <option key={t.id} value={t.id}>Table {t.tile.col}, {t.tile.row} · {t.state}</option>)}
                </select></label>
                <button disabled={!tableId} onClick={() => send({ type: 'moveTable', id: tableId, tile: { col, row }, revision: hud.construction.revision })}>Move</button>
                <button disabled={!tableId} onClick={() => {
                  send({ type: 'sellTable', id: tableId, revision: hud.construction.revision }); setTableId('')
                }}>Sell · {hud.construction.tableResale}</button>
              </div>
              <p>Choose a tile before placing or moving. Access routes and occupied tiles are protected.</p>
            </>}
          </>
        )}
        {tab === 'Upgrades' && (
          <>
            <p>Upgrades apply immediately. Pizzas already baking keep their original finish time.</p>
            {hud.upgrades.map(({ id, level, cost }) => (
              <div className="entry" key={id}>
                <ArrowUpCircle size={28} color="#248453" />
                <div>
                  <b>
                    {upgrades[id].label} &middot; Level {level + 1}
                  </b>
                  <small>
                    {stat(id, level)}
                    {cost ? ' to ' + stat(id, level + 1) : ''}
                  </small>
                </div>
                <button
                  aria-label={'Upgrade ' + upgrades[id].label}
                  disabled={!cost || cost > hud.coins}
                  onClick={() => send({ type: 'upgrade', upgrade: id })}
                >
                  {cost ? (
                    <>
                      {cost} <CircleDollarSign size={16} />
                    </>
                  ) : (
                    'Max'
                  )}
                </button>
              </div>
            ))}
          </>
        )}
        {tab === 'Staff' && (
          <>
            <p>
              Hire a chef after 6 paid orders, then a cashier. Staff prepare and serve pizzas.
              Salaries are charged every {hud.salarySeconds} simulated seconds.
            </p>
            <div className="totals"><div>Staff <b>{hud.staff.length}/{hud.staffLimit}</b></div></div>
            {hud.staffRoles.map((role) => (
              <div className="entry" key={role.id}>
                <div>
                  <b>{role.name} · {role.cost} coins</b>
                  <small>
                    {{ chef: 'Prepares and shelves pizzas.', cashier: 'Accepts and serves takeaway orders.',
                      inventory: 'Unavailable.', waiter: 'Delivers to tables and collects payments.',
                      cleaner: 'Cleans dirty tables.', general: 'Helps with support tasks.' }[role.id]}
                    {' '}Salary {role.salary} per interval.
                  </small>
                  {!role.unlocked && <small>Requires {role.unlockAfterOrders} paid orders{role.id !== 'chef' ? ' and a hired chef' : ''}.</small>}
                </div>
                <button
                  disabled={!role.unlocked || hud.coins < role.cost || hud.staff.length >= hud.staffLimit}
                  onClick={() => send({ type: 'hire', role: role.id, sequence: hud.employeeSequence })}
                >Hire {role.name}</button>
              </div>
            ))}
            {hud.staff.map((worker) => {
              const role = hud.staffRoles.find((r) => r.id === worker.role)!
              const cost = role.upgradeCost * worker.level
              return (
                <div className="staff-card" key={worker.id}>
                  <b>{worker.name} · Level {worker.level}</b>
                  <small>
                    {worker.paid ? worker.state.toLowerCase().replaceAll('_', ' ') : 'Salary unpaid · paused'}
                    {worker.task ? ' · ' + worker.task : ''} · XP {worker.experience}
                  </small>
                  {!!worker.items.length && <small>Carrying {worker.items.join(', ')}</small>}
                  <div className="staff-controls">
                    <label>Work area
                      <select value={worker.area} onChange={(e) => send({
                        type: 'assign', employeeId: worker.id, area: Number(e.target.value),
                      })}>
                        {hud.workAreas.map((a, i) => <option key={i} value={i}>Tile {a.col}, {a.row}</option>)}
                      </select>
                    </label>
                    <label>Priority
                      <select value={worker.priority} onChange={(e) => send({
                        type: 'priority', employeeId: worker.id, priority: Number(e.target.value),
                      })}>
                        <option value={0}>Low</option><option value={1}>Normal</option><option value={2}>High</option>
                      </select>
                    </label>
                  </div>
                  <div className="staff-controls">
                    <button disabled={worker.level >= hud.maxStaffLevel ||
                      worker.experience < worker.level * hud.experiencePerLevel || hud.coins < cost}
                      onClick={() => send({ type: 'train', employeeId: worker.id })}>
                      Train · {cost}
                    </button>
                    {dismissId === worker.id ? <>
                      <button onClick={() => { send({ type: 'dismiss', employeeId: worker.id }); setDismissId(null) }}>
                        Confirm dismissal
                      </button>
                      <button onClick={() => setDismissId(null)}>Cancel</button>
                    </> : <button onClick={() => setDismissId(worker.id)}>Dismiss</button>}
                  </div>
                </div>
              )
            })}
            {!!hud.recovery.length && <>
              <h3>Recovery inventory</h3>
              <p>Items recovered from interrupted tasks can be collected into your bag.</p>
              {hud.recovery.map((s) => (
                <div className="entry" key={s.itemId}>
                  <div>{s.label} × {s.quantity}</div>
                  <button disabled={hud.carried >= hud.capacity}
                    onClick={() => send({ type: 'recoverItem', item: s.itemId })}>Collect</button>
                </div>
              ))}
            </>}
          </>
        )}
        {tab === 'Ledger' && (
          <>
            <p>Profit {hud.performance.profit} coins · {hud.performance.seats} seats ·
              {' '}{hud.performance.abandoned} abandoned · Reputation {hud.performance.reputation}</p>
            <div className="totals">
              {hud.performance.milestones.map((m) => <div key={m.name}>{m.name} <b>{m.done ? '✓' : '○'}</b></div>)}
            </div>
            {hud.performance.bottleneck && <p>{hud.performance.bottleneck}</p>}
            <div className="totals">
              <div>
                Sales<b>{hud.sales}</b>
              </div>
              <div>
                Earned<b>+{hud.earned}</b>
              </div>
              <div>
                Spent<b>{hud.spent}</b>
              </div>
            </div>
            {!hud.receipts.length && <p>Your first purchase or takeaway sale will appear here.</p>}
            {hud.receipts.map((t) => (
              <div className="entry" key={t.id}>
                <div>
                  <b>{t.description}</b>
                  <small>
                    Receipt #{t.id.split('/').pop()} &middot; {seconds(t.tick)} elapsed
                  </small>
                </div>
                <strong className={t.deltaCoins > 0 ? 'credit' : ''}>
                  {t.deltaCoins > 0 ? '+' : ''}
                  {t.deltaCoins}
                </strong>
              </div>
            ))}
          </>
        )}
      </div>
    </dialog>
  )
}
