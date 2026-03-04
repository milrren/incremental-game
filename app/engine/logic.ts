import * as R from 'ramda';
import { GameState } from './state';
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
