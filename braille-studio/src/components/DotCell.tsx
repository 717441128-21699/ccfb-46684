/** 六点盲文方格：左列 1/2/3，右列 4/5/6；凸起为实心圆，支持点击联动高亮 */
import type { CellRole } from '../braille/types';

interface DotCellProps {
  dots: number[];
  role?: CellRole;
  selected?: boolean;
  blank?: boolean;
  size?: number;
  onClick?: () => void;
  title?: string;
}

const ROLE_COLOR: Record<CellRole, string> = {
  initial: 'var(--dot-initial)',
  final: 'var(--dot-final)',
  tone: 'var(--dot-tone)',
  'number-sign': 'var(--dot-sign)',
  digit: 'var(--dot-sign)',
  'letter-sign': 'var(--dot-sign)',
  letter: 'var(--dot-letter)',
  punct: 'var(--dot-punct)',
  connector: 'var(--dot-connector)',
  unknown: 'var(--dot-unknown)',
};

export function DotCell({ dots, role, selected, blank, size = 26, onClick, title }: DotCellProps) {
  const positions: Record<number, { x: number; y: number }> = {
    1: { x: 9, y: 8 },
    2: { x: 9, y: 19 },
    3: { x: 9, y: 30 },
    4: { x: 25, y: 8 },
    5: { x: 25, y: 19 },
    6: { x: 25, y: 30 },
  };
  const radius = 3.4;
  return (
    <svg
      width={size}
      height={size * 1.4}
      viewBox="0 0 34 40"
      className={`dot-cell ${selected ? 'dot-cell--selected' : ''} ${blank ? 'dot-cell--blank' : ''}`}
      onClick={onClick}
      role={onClick ? 'button' : undefined}
      aria-label={title}
    >
      <rect x={1} y={1} width={32} height={38} rx={4} className="dot-cell__frame" />
      {Object.entries(positions).map(([n, p]) => {
        const dotNo = Number(n);
        const raised = dots.includes(dotNo);
        return (
          <circle
            key={n}
            cx={p.x}
            cy={p.y}
            r={radius}
            className={raised ? 'dot-cell__dot dot-cell__dot--raised' : 'dot-cell__dot'}
            fill={raised && role ? ROLE_COLOR[role] : undefined}
          />
        );
      })}
    </svg>
  );
}
