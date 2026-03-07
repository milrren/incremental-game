export interface Producer {
  count: number;
  baseCost: number;
  baseProduction: number;
  rate: number;
}

export type TowerUpgradeType = 'damage' | 'attackSpeed' | 'maxHp';

export interface Enemy {
  id: number;
  hp: number;
  maxHp: number;
  speed: number;
  damage: number;
  rewardGold: number;
  progress: number;
}

export interface TowerState {
  hp: number;
  maxHp: number;
  damage: number;
  attackSpeed: number;
  attackCooldown: number;
  minTargetProgress: number;
  upgrades: Record<TowerUpgradeType, number>;
}

export interface CombatState {
  wave: number;
  isWaveActive: boolean;
  enemies: Enemy[];
  spawnedInWave: number;
  enemiesInWave: number;
  spawnTimer: number;
  killsInWave: number;
  totalKills: number;
}

export interface GameNotification {
  id: string;
  message: string;
  type: 'success' | 'info' | 'gold' | 'warning';
}

export interface GameState {
  gold: number;
  lastSavedAt: number;
  producers: {
    miner: Producer;
  };
  tower: TowerState;
  combat: CombatState;
  notifications: GameNotification[];
}

export const INITIAL_STATE: GameState = {
  gold: 10,
  lastSavedAt: Date.now(),
  producers: {
    miner: {
      count: 0,
      baseCost: 10,
      baseProduction: 2,
      rate: 1.15
    }
  },
  tower: {
    hp: 120,
    maxHp: 120,
    damage: 10,
    attackSpeed: 1,
    attackCooldown: 0,
    minTargetProgress: 62,
    upgrades: {
      damage: 0,
      attackSpeed: 0,
      maxHp: 0
    }
  },
  combat: {
    wave: 1,
    isWaveActive: false,
    enemies: [],
    spawnedInWave: 0,
    enemiesInWave: 0,
    spawnTimer: 0,
    killsInWave: 0,
    totalKills: 0
  },
  notifications: []
};