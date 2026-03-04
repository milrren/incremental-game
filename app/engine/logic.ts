import * as R from 'ramda';
import { GameState, GameNotification } from './state';
import { calculateCost, calculateTotalTPS } from './math'; // <- Correção: Importando o que faltava

export const addGold = (amount: number) =>
  R.evolve({ gold: R.add(amount) });

export const tick = (deltaTime: number) => (state: GameState) => {
  const production = calculateTotalTPS(state) * deltaTime;
  return addGold(production)(state);
};

export const buyProducer = (type: keyof GameState['producers']) => (state: GameState) => {
  const producer = state.producers[type];
  const cost = calculateCost(producer.baseCost, producer.rate, producer.count);

  if (state.gold < cost) return state;

  // Usando R.pipe para encadear a subtração do ouro e o incremento do produtor
  return R.pipe(
    R.evolve({
      gold: R.add(-cost),
      producers: {
        [type]: { count: R.inc }
      }
    })
  )(state);
};

// Adiciona uma notificação ao array
export const notify = (message: string, type: GameNotification['type'] = 'info') =>
  R.evolve({
    notifications: R.append({
      id: Math.random().toString(36).substring(2, 9),
      message,
      type
    })
  });

export const dismissNotification = (id: string) =>
  (state: GameState): GameState =>
    R.evolve({
      // Usamos o casting 'as GameNotification[]' para remover o 'readonly'
      notifications: R.reject(R.propEq(id, 'id')) as (notifs: GameNotification[]) => GameNotification[]
    }, state) as GameState; // Forçamos o retorno final a ser GameState
