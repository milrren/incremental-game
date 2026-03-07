import { GameNotification, GameState, TowerUpgradeType } from './state';
import {
  calculateCost,
  calculateTotalTPS,
  getEnemiesInWave,
  getEnemyStatsForWave,
  getSpawnIntervalForWave,
  getTowerUpgradeCost,
  getWaveClearReward
} from './math';

export const addGold = (amount: number) =>
  (state: GameState): GameState => ({ ...state, gold: state.gold + amount });

const createNotification = (
  message: string,
  type: GameNotification['type']
): GameNotification => ({
  id: Math.random().toString(36).substring(2, 9),
  message,
  type
});

const applyEconomyTick = (deltaTime: number, state: GameState): GameState => {
  const production = calculateTotalTPS(state) * deltaTime;
  return { ...state, gold: state.gold + production };
};

const applyTowerAttack = (deltaTime: number, state: GameState): GameState => {
  const cooldown = Math.max(0, state.tower.attackCooldown - deltaTime);

  if (state.combat.enemies.length === 0) {
    return {
      ...state,
      tower: {
        ...state.tower,
        attackCooldown: cooldown
      }
    };
  }

  const enemies = [...state.combat.enemies];
  const targetIndex = enemies
    .map((enemy, index) => ({ enemy, index }))
    .filter(({ enemy }) => enemy.progress >= state.tower.minTargetProgress)
    .sort((a, b) => b.enemy.progress - a.enemy.progress)[0]?.index;

  let nextCooldown = cooldown;

  if (targetIndex !== undefined && cooldown <= 0) {
    enemies[targetIndex] = {
      ...enemies[targetIndex],
      hp: enemies[targetIndex].hp - state.tower.damage
    };
    nextCooldown += 1 / state.tower.attackSpeed;
  }

  return {
    ...state,
    tower: {
      ...state.tower,
      attackCooldown: nextCooldown
    },
    combat: {
      ...state.combat,
      enemies
    }
  };
};

const applyEnemyMovementAndResolution = (deltaTime: number, state: GameState): GameState => {
  let goldGained = 0;
  let hpDamageToTower = 0;
  let kills = 0;

  const survivingEnemies = state.combat.enemies
    .map((enemy) => ({
      ...enemy,
      progress: enemy.progress + enemy.speed * deltaTime
    }))
    .filter((enemy) => {
      if (enemy.hp <= 0) {
        goldGained += enemy.rewardGold;
        kills += 1;
        return false;
      }

      if (enemy.progress >= 100) {
        hpDamageToTower += enemy.damage;
        return false;
      }

      return true;
    });

  return {
    ...state,
    gold: state.gold + goldGained,
    tower: {
      ...state.tower,
      hp: Math.max(0, state.tower.hp - hpDamageToTower)
    },
    combat: {
      ...state.combat,
      enemies: survivingEnemies,
      killsInWave: state.combat.killsInWave + kills,
      totalKills: state.combat.totalKills + kills
    }
  };
};

const applyWaveSpawn = (deltaTime: number, state: GameState): GameState => {
  if (!state.combat.isWaveActive || state.combat.spawnedInWave >= state.combat.enemiesInWave) {
    return state;
  }

  const interval = getSpawnIntervalForWave(state.combat.wave);
  const enemies = [...state.combat.enemies];
  let spawnedInWave = state.combat.spawnedInWave;
  let spawnTimer = state.combat.spawnTimer + deltaTime;
  const template = getEnemyStatsForWave(state.combat.wave);

  while (spawnTimer >= interval && spawnedInWave < state.combat.enemiesInWave) {
    spawnedInWave += 1;
    spawnTimer -= interval;

    enemies.push({
      id: Date.now() + spawnedInWave,
      hp: template.hp,
      maxHp: template.hp,
      speed: template.speed,
      damage: template.damage,
      rewardGold: template.rewardGold,
      progress: 0
    });
  }

  return {
    ...state,
    combat: {
      ...state.combat,
      enemies,
      spawnTimer,
      spawnedInWave
    }
  };
};

const resolveWaveOutcome = (state: GameState): GameState => {
  if (!state.combat.isWaveActive) return state;

  if (state.tower.hp <= 0) {
    return {
      ...state,
      combat: {
        ...state.combat,
        isWaveActive: false,
        enemies: [],
        spawnedInWave: 0,
        enemiesInWave: 0,
        spawnTimer: 0,
        killsInWave: 0
      },
      tower: {
        ...state.tower,
        hp: state.tower.maxHp,
        attackCooldown: 0
      },
      notifications: [
        ...state.notifications,
        createNotification('A torre caiu. Recuo tatico e reparo automatico.', 'warning')
      ]
    };
  }

  const waveFinished =
    state.combat.spawnedInWave >= state.combat.enemiesInWave && state.combat.enemies.length === 0;

  if (!waveFinished) return state;

  const reward = getWaveClearReward(state.combat.wave);
  const nextWave = state.combat.wave + 1;

  return {
    ...state,
    gold: state.gold + reward,
    combat: {
      ...state.combat,
      wave: nextWave,
      isWaveActive: false,
      spawnedInWave: 0,
      enemiesInWave: 0,
      spawnTimer: 0,
      killsInWave: 0
    },
    notifications: [
      ...state.notifications,
      createNotification(`Onda ${state.combat.wave} concluida! +${reward} ouro.`, 'success')
    ]
  };
};

export const tick = (deltaTime: number) => (state: GameState) => {
  let next = applyEconomyTick(deltaTime, state);

  if (!next.combat.isWaveActive) {
    return next;
  }

  next = applyWaveSpawn(deltaTime, next);
  next = applyTowerAttack(deltaTime, next);
  next = applyEnemyMovementAndResolution(deltaTime, next);
  next = resolveWaveOutcome(next);

  return next;
};

export const applyOfflineProgress = (secondsOffline: number) => (state: GameState): GameState => {
  const clampedSeconds = Math.max(0, Math.min(secondsOffline, 8 * 60 * 60));
  const production = calculateTotalTPS(state) * clampedSeconds;
  return { ...state, gold: state.gold + production };
};

export const buyProducer = (type: keyof GameState['producers']) => (state: GameState) => {
  const producer = state.producers[type];
  const cost = calculateCost(producer.baseCost, producer.rate, producer.count);

  if (state.gold < cost) return state;

  return {
    ...state,
    gold: state.gold - cost,
    producers: {
      ...state.producers,
      [type]: {
        ...state.producers[type],
        count: state.producers[type].count + 1
      }
    }
  };
};

export const startWave = () => (state: GameState): GameState => {
  if (state.combat.isWaveActive) return state;

  return {
    ...state,
    combat: {
      ...state.combat,
      isWaveActive: true,
      enemies: [],
      spawnedInWave: 0,
      enemiesInWave: getEnemiesInWave(state.combat.wave),
      spawnTimer: 0,
      killsInWave: 0
    },
    notifications: [
      ...state.notifications,
      createNotification(`Onda ${state.combat.wave} iniciada!`, 'info')
    ]
  };
};

export const buyTowerUpgrade = (type: TowerUpgradeType) => (state: GameState): GameState => {
  const cost = getTowerUpgradeCost(state, type);
  if (state.gold < cost) return state;

  const updatedTower = {
    ...state.tower,
    upgrades: {
      ...state.tower.upgrades,
      [type]: state.tower.upgrades[type] + 1
    }
  };

  if (type === 'damage') {
    updatedTower.damage = updatedTower.damage + 3;
  }

  if (type === 'attackSpeed') {
    updatedTower.attackSpeed = Number((updatedTower.attackSpeed + 0.15).toFixed(2));
    updatedTower.minTargetProgress = Math.max(
      34,
      Number((updatedTower.minTargetProgress - 2.5).toFixed(2))
    );
  }

  if (type === 'maxHp') {
    updatedTower.maxHp = updatedTower.maxHp + 30;
    updatedTower.hp = updatedTower.hp + 30;
  }

  return {
    ...state,
    gold: state.gold - cost,
    tower: updatedTower,
    notifications: [
      ...state.notifications,
      createNotification('Melhoria da torre adquirida.', 'success')
    ]
  };
};

export const repairTower = () => (state: GameState): GameState => {
  if (state.tower.hp >= state.tower.maxHp) return state;

  const missingHp = state.tower.maxHp - state.tower.hp;
  const cost = Math.ceil(missingHp * 0.5);
  if (state.gold < cost) return state;

  return {
    ...state,
    gold: state.gold - cost,
    tower: {
      ...state.tower,
      hp: state.tower.maxHp
    },
    notifications: [
      ...state.notifications,
      createNotification(`Torre reparada por ${cost} de ouro.`, 'info')
    ]
  };
};

export const notify = (message: string, type: GameNotification['type'] = 'info') =>
  (state: GameState): GameState => ({
    ...state,
    notifications: [...state.notifications, createNotification(message, type)]
  });

export const dismissNotification = (id: string) =>
  (state: GameState): GameState => ({
    ...state,
    notifications: state.notifications.filter((notification) => notification.id !== id)
  });
