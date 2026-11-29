import { useMemo } from 'react';
import { scale, tokens, type TokenName } from '@hassan-kamel/poc-tokens';

export function useTokens() {
  return useMemo(() => tokens, []);
}

export function useToken(name: TokenName) {
  return useTokens()[name];
}

export function useSpacing(steps: number) {
  return useMemo(() => scale(tokens.spaceUnit, steps), [steps]);
}
