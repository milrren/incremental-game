import * as R from 'ramda';
import { GameState, INITIAL_STATE } from './state';
import { tick, notify } from './logic';

const STORAGE_KEY = 'idle_game_save_v1';

export const saveGame = (state: GameState): void => {
  if (typeof window === 'undefined') return;

  // Atualizamos o timestamp antes de salvar
  const stateWithTimestamp = R.assoc('lastSavedAt', Date.now(), state);
  localStorage.setItem(STORAGE_KEY, JSON.stringify(stateWithTimestamp));
};

export const loadGame = (): GameState => {
  if (typeof window === 'undefined') return INITIAL_STATE;

  const saved = localStorage.getItem(STORAGE_KEY);
  if (!saved) return INITIAL_STATE;

  try {
    const parsed = JSON.parse(saved);

    return R.pipe(
      // 1. Garante que propriedades novas existam (Merge com Initial State)
      (data: any) => R.mergeDeepRight(INITIAL_STATE, data) as GameState,

      // 2. Calcula o progresso offline e aplica o tick
      // Dentro do loadGame, no pipe:
      (state: GameState) => {
        const secondsOffline = (Date.now() - state.lastSavedAt) / 1000;

        if (secondsOffline > 1) { // Só notifica se passou mais de 1 segundo
          const previousGold = state.gold;
          const newState = tick(secondsOffline)(state);
          const goldGained = newState.gold - previousGold;

          if (goldGained > 0) {
            return notify(
              `Bem-vindo de volta! Ganhaste ${Math.floor(goldGained)} de ouro enquanto estavas fora.`,
              'gold'
            )(newState) as GameState;
          }
        }
        return state;
      },

      // 3. Atualiza o timestamp para o momento atual
      R.assoc('lastSavedAt', Date.now())
    )(parsed);

  } catch (error) {
    console.error("Erro ao carregar o save:", error);
    return INITIAL_STATE;
  }
};