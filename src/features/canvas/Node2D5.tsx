import { memo, useMemo } from 'react';
import type { NodeKind } from '$domain/types';
import { renderNode2D5 } from '$lib/iconRegistry';

interface Props {
  kind: NodeKind;
  selected: boolean;
  overloaded: boolean;
  load: number;
}

export const Node2D5 = memo(function Node2D5({ kind, selected, overloaded, load }: Props) {
  // Bucket `load` so memoization wins even under continuous sim updates
  const bucket = Math.round(load * 10);
  const html = useMemo(
    () => renderNode2D5(kind, { selected, overloaded, load: bucket / 10 }),
    [kind, selected, overloaded, bucket],
  );
  return <div style={{ width: 110, height: 90 }} dangerouslySetInnerHTML={{ __html: html }} />;
});
