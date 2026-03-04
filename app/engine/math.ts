import * as R from 'ramda';

/**
 * Calcula o custo usando composição funcional.
 * Recebe base, taxa e quantidade.
 */
export const calculateCost = (base: number, rate: number, count: number): number =>
  R.pipe(
    Math.pow,        // (rate, count) -> rate^count
    R.multiply(base), // (result) -> result * base
    Math.floor       // finaliza como inteiro
  )(rate, count);

export const calculateTotalTPS = (state: any): number => {
  const { miner } = state.producers;
  return miner.count * miner.baseProduction;
};
