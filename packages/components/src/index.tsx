import type { CSSProperties, ReactElement } from 'react';
import { tokens } from '@hassan-kamel/poc-tokens';
import { useTokens } from '@hassan-kamel/poc-hooks';

export type ButtonProps = {
  label: string;
};

export function Button({ label }: ButtonProps): ReactElement {
  const palette = useTokens();
  const style: CSSProperties = {
    background: palette.colorAccent,
    color: '#FFFFFF',
    borderRadius: palette.radiusMd,
    padding: `${tokens.spaceUnit * 2}px ${tokens.spaceUnit * 4}px`,
    border: 'none',
    fontFamily: 'inherit',
    cursor: 'pointer',
  };

  return (
    <button type="button" style={style}>
      {label}
    </button>
  );
}
