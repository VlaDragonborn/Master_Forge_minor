import { Radio, SimpleGrid, Text, ThemeIcon } from '@mantine/core';
import {
  IconBox,
  IconSparkles,
  IconSwords,
  IconUser,
} from '@tabler/icons-react';
import classes from './TypePicker.module.css';

const TYPES = [
  { value: 'npc', label: 'NPC', hint: 'неважный, но живой', icon: IconUser },
  { value: 'event', label: 'Событие', hint: 'случай в пути', icon: IconSparkles },
  { value: 'loot', label: 'Лут', hint: 'что в сундуке', icon: IconBox },
  { value: 'encounter', label: 'Бой', hint: 'столкновение', icon: IconSwords },
];

export default function TypePicker({ value, onChange }) {
  return (
    <Radio.Group value={value} onChange={onChange} aria-label="Тип генерации">
      <SimpleGrid cols={2} spacing={8} className={classes.grid}>
        {TYPES.map((type) => {
          const Icon = type.icon;
          return (
            <Radio.Card
              key={type.value}
              value={type.value}
              className={classes.card}
              data-active={value === type.value || undefined}
            >
              <ThemeIcon variant="subtle" color="brass" size={22} className={classes.icon}>
                <Icon size={18} stroke={1.75} aria-hidden="true" />
              </ThemeIcon>
              <span className={classes.text}>
                <Text component="span" className={classes.label}>
                  {type.label}
                </Text>
                <Text component="span" className={classes.hint}>
                  {type.hint}
                </Text>
              </span>
            </Radio.Card>
          );
        })}
      </SimpleGrid>
    </Radio.Group>
  );
}
