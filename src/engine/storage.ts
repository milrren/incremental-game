import { GameState, INITIAL_STATE } from './state';
import { applyOfflineProgress, notify } from './logic';

const STORAGE_KEY_V2 = 'idle_game_save_v2';
const STORAGE_KEY_V1 = 'idle_game_save_v1';

export const saveGame = (state: GameState): void => {
  if (typeof window === 'undefined') return;

  const stateWithTimestamp: GameState = {
    ...state,
    lastSavedAt: Date.now()
  };

  localStorage.setItem(STORAGE_KEY_V2, JSON.stringify(stateWithTimestamp));
};

export const loadGame = (): GameState => {
  if (typeof window === 'undefined') return INITIAL_STATE;

  const saved = localStorage.getItem(STORAGE_KEY_V2) ?? localStorage.getItem(STORAGE_KEY_V1);
  if (!saved) return INITIAL_STATE;

  try {
    const parsed = JSON.parse(saved);
    const mergedState: GameState = {
      ...INITIAL_STATE,
      ...parsed,
      producers: {
        ...INITIAL_STATE.producers,
        ...(parsed.producers ?? {})
      },
      tower: {
        ...INITIAL_STATE.tower,
        ...(parsed.tower ?? {}),
        upgrades: {
          ...INITIAL_STATE.tower.upgrades,
          ...(parsed.tower?.upgrades ?? {})
        }
      },
      combat: {
        ...INITIAL_STATE.combat,
        ...(parsed.combat ?? {}),
        enemies: Array.isArray(parsed.combat?.enemies) ? parsed.combat.enemies : []
      },
      notifications: Array.isArray(parsed.notifications) ? parsed.notifications : []
    };

    const secondsOffline = (Date.now() - mergedState.lastSavedAt) / 1000;

    if (secondsOffline > 1) {
      const previousGold = mergedState.gold;
      const newState = applyOfflineProgress(secondsOffline)(mergedState);
      const goldGained = newState.gold - previousGold;

      if (goldGained > 0) {
        return notify(
          `Bem-vindo de volta! Ganhaste ${Math.floor(goldGained)} de ouro enquanto estavas fora.`,
          'gold'
        )({
          ...newState,
          lastSavedAt: Date.now()
        });
      }
    }

    return {
      ...mergedState,
      lastSavedAt: Date.now()
    };

  } catch (error) {
    console.error('Erro ao carregar o save:', error);
    return INITIAL_STATE;
  }
};