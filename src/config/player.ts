export const movement = {
  speed: 3.6, // grid units per second
  acceleration: 24,
  braking: 34,
  radius: 0.22,
  reach: 0.82, // distance from a station access point
  cooldownTicks: 8,
}

export const upgrades = {
  speed: { label: 'Quick feet', values: [movement.speed, 4.2, 4.8], costs: [35, 65], unit: 'tiles/s' },
  capacity: { label: 'Bigger bag', values: [3, 4, 5, 6], costs: [30, 50, 80], unit: 'items' },
  interaction: {
    label: 'Quick hands',
    values: [movement.cooldownTicks, 6, 4],
    costs: [25, 45],
    unit: 'ticks',
  },
  oven: { label: 'Brick oven', values: [1, 2, 3], costs: [60, 100], unit: 'slots' },
} as const
export const ovenTimeFactors = [1, 0.8, 0.65] as const
export type UpgradeId = keyof typeof upgrades
