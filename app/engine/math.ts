import * as R from 'ramda';
import { Producer, GameState } from './state';

export const calculateCost = (base: number, rate: number, count: number): number =>
  R.pipe(
    (r: number, c: number) => Math.pow(r, c),
    R.multiply(base),
    Math.floor
  )(rate, count);

// Agora com tipagem correta
export const getProducerCost = (producer: Producer): number => 
  calculateCost(producer.baseCost, producer.rate, producer.count);

export const calculateTotalTPS = (state: GameState): number => {
  const { miner } = state.producers;
  return miner.count * miner.baseProduction;
};