import { GameState, Producer, TowerUpgradeType } from './state';

export const calculateCost = (base: number, rate: number, count: number): number =>
  Math.floor(base * Math.pow(rate, count));

export const getProducerCost = (producer: Producer): number =>
  calculateCost(producer.baseCost, producer.rate, producer.count);

export const calculateTotalTPS = (state: GameState): number => {
  const { miner } = state.producers;
  return miner.count * miner.baseProduction;
};

const UPGRADE_CONFIG: Record<TowerUpgradeType, { base: number; rate: number }> = {
  damage: { base: 30, rate: 1.22 },
  attackSpeed: { base: 35, rate: 1.24 },
  maxHp: { base: 45, rate: 1.28 }
};

export const getTowerUpgradeCost = (state: GameState, type: TowerUpgradeType): number => {
  const level = state.tower.upgrades[type];
  const { base, rate } = UPGRADE_CONFIG[type];
  return calculateCost(base, rate, level);
};

export const getEnemiesInWave = (wave: number): number => 5 + wave * 2;

export const getSpawnIntervalForWave = (wave: number): number => Math.max(0.35, 1.15 - wave * 0.03);

export const getEnemyStatsForWave = (wave: number) => ({
  hp: Math.floor(24 * Math.pow(1.18, wave - 1)),
  speed: 8 + wave * 0.35,
  damage: Math.floor(8 + wave * 1.6),
  rewardGold: Math.floor(4 + wave * 1.25)
});

export const getWaveClearReward = (wave: number): number =>
  Math.floor(28 * Math.pow(1.22, wave - 1));

export const getTowerDPS = (state: GameState): number => state.tower.damage * state.tower.attackSpeed;