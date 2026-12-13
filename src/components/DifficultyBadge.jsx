import { Badge } from '@mantine/core';
import { DIFFICULTY_MAP } from '../data/meta.js';

const LABEL_TO_VALUE = {
  'Лёгкая': 'easy',
  'Средняя': 'medium',
  'Тяжёлая': 'high',
  'Смертельная': 'deadly',
  'Низкая': 'easy',
  'Умеренная': 'medium',
  'Высокая': 'high',
  'Любая': 'any',
  'Ниже лёгкой': 'easy',
  'Выше высокой': 'deadly',
  'Выше смертельной': 'deadly',
};

export function difficultyValueFromLabel(label) {
  return LABEL_TO_VALUE[label] ?? null;
}

const COLORS = {
  any: '#958874',
  easy: '#5F7D59',
  medium: '#C9A24B',
  high: '#C97A3E',
  deadly: '#A33A32',
};

export default function DifficultyBadge({ value, ruleset = '5e', label }) {
  const item = DIFFICULTY_MAP[value] ?? DIFFICULTY_MAP.any;
  const text = label ?? item.labels?.[ruleset] ?? item.label;
  return (
    <Badge
      variant="outline"
      color="gray"
      leftSection={
        <span
          aria-hidden="true"
          style={{
            width: 8,
            height: 8,
            borderRadius: 999,
            background: COLORS[value] ?? COLORS.any,
            display: 'inline-block',
          }}
        />
      }
      styles={{ label: { textTransform: 'none', letterSpacing: '0.02em' } }}
    >
      {text}
    </Badge>
  );
}
