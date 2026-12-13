import {
  Button,
  Chip,
  Collapse,
  Group,
  NumberInput,
  Paper,
  SegmentedControl,
  Select,
  Switch,
  Text,
} from '@mantine/core';
import { IconSparkles } from '@tabler/icons-react';
import { LOCATIONS } from '../data/locations.js';
import { RACES } from '../data/npc.js';
import { TONES } from '../data/tones.js';
import {
  MAX_MONSTERS,
  RULESETS,
  TYPE_LABELS,
  difficultiesFor,
  difficultyLabel,
} from '../data/meta.js';
import {
  LOOT_CATEGORIES,
  LOOT_CATEGORY_LABELS,
  LOOT_SOURCES,
} from '../data/loot.js';
import { nounRu } from '../lib/text.js';
import TypePicker from './TypePicker.jsx';
import classes from './GeneratorPanel.module.css';

const DOT_COLORS = {
  any: '#958874',
  easy: '#5F7D59',
  medium: '#C9A24B',
  high: '#C97A3E',
  deadly: '#A33A32',
};

const LEVELS = Array.from({ length: 20 }, (_, index) => ({
  value: String(index + 1),
  label: String(index + 1),
}));

const MONSTER_COUNTS = [
  { value: 'auto', label: 'Авто (по игрокам)' },
  ...Array.from({ length: MAX_MONSTERS }, (_, index) => ({
    value: String(index + 1),
    label: String(index + 1),
  })),
];

export default function GeneratorPanel({ params, onChange, onGenerate }) {
  const set = (patch) => {
    const next = { ...params, ...patch };
    if (next.ruleset === '5.5' && next.difficulty === 'deadly') {
      next.difficulty = 'high';
    }
    onChange(next);
  };
  const isEncounter = params.type === 'encounter';
  const isNpc = params.type === 'npc';
  const isLoot = params.type === 'loot';
  const showTone = !isEncounter;
  const showRuleset = isNpc || isEncounter;

  const difficultyOptions = difficultiesFor(params.ruleset).map((item) => ({
    value: item.value,
    label: difficultyLabel(item.value, params.ruleset),
  }));

  const summaryParts = [
    TYPE_LABELS[params.type],
    `уровень ${params.level}`,
    LOCATIONS.find((location) => location.value === params.location)?.label,
  ];

  if (isNpc) {
    summaryParts.push(params.raceMode === 'fixed' ? params.race : 'любая раса');
  }
  if (isLoot) {
    summaryParts.push(LOOT_CATEGORY_LABELS[params.category] ?? 'без предпочтения');
  }
  if (isEncounter) {
    summaryParts.push(
      `${params.players} ${nounRu(params.players, ['игрок', 'игрока', 'игроков'])}`,
      params.monsterCount === 'auto'
        ? 'монстров: авто'
        : `монстров: ${params.monsterCount}`,
      difficultyLabel(params.difficulty, params.ruleset)
    );
  }
  if (showTone) {
    summaryParts.push(TONES.find((tone) => tone.value === params.tone)?.label);
  }
  if (showRuleset) {
    summaryParts.push(params.ruleset);
  }

  return (
    <Paper component="aside" className={classes.panel} aria-label="Параметры генерации">
      <div className={classes.block}>
        <Text className={classes.caption}>Что генерируем</Text>
        <TypePicker value={params.type} onChange={(value) => set({ type: value })} />
      </div>

      <div className={classes.block}>
        <Select
          label="Уровень партии"
          data={LEVELS}
          value={String(params.level)}
          onChange={(value) => value && set({ level: Number(value) })}
          allowDeselect={false}
          checkIconPosition="right"
          maxDropdownHeight={280}
          classNames={{ label: classes.label }}
        />

        <div>
          <Text className={classes.label}>Локация</Text>
          <Chip.Group
            value={params.location}
            onChange={(value) => value && set({ location: value })}
          >
            <div className={classes.chips}>
              {LOCATIONS.map((location) => (
                <Chip key={location.value} value={location.value} size="md">
                  {location.label}
                </Chip>
              ))}
            </div>
          </Chip.Group>
        </div>

        {showTone && (
          <Select
            label="Тон"
            data={TONES.map((tone) => ({ value: tone.value, label: tone.label }))}
            value={params.tone}
            onChange={(value) => value && set({ tone: value })}
            allowDeselect={false}
            checkIconPosition="right"
            maxDropdownHeight={280}
            classNames={{ label: classes.label }}
          />
        )}

        {showRuleset && (
          <div>
            <Text className={classes.label}>Редакция</Text>
            <SegmentedControl
              fullWidth
              value={params.ruleset}
              onChange={(value) => set({ ruleset: value })}
              data={RULESETS.map((ruleset) => ({
                value: ruleset.value,
                label: ruleset.label,
              }))}
            />
          </div>
        )}
      </div>

      {isNpc && (
        <div className={classes.block}>
          <Switch
            checked={params.raceMode === 'fixed'}
            onChange={(event) =>
              set({
                raceMode: event.currentTarget.checked ? 'fixed' : 'any',
                race: event.currentTarget.checked ? params.race ?? 'человек' : params.race,
              })
            }
            label="Указать расу"
            classNames={{ label: classes.label }}
          />
          <Collapse expanded={params.raceMode === 'fixed'}>
            <Select
              label="Раса"
              data={RACES.map((race) => ({ value: race, label: race }))}
              value={params.race}
              onChange={(value) => value && set({ race: value })}
              placeholder="Выбери расу"
              allowDeselect={false}
              checkIconPosition="right"
              classNames={{ label: classes.label }}
            />
          </Collapse>
          {params.raceMode !== 'fixed' && (
            <Text className={classes.hint}>Любая из 8 рас</Text>
          )}
        </div>
      )}

      {isLoot && (
        <div className={classes.block}>
          <Select
            label="Источник"
            data={LOOT_SOURCES.map((source) => ({
              value: source.value,
              label: source.label,
            }))}
            value={params.source}
            onChange={(value) => value && set({ source: value })}
            allowDeselect={false}
            checkIconPosition="right"
            maxDropdownHeight={280}
            classNames={{ label: classes.label }}
          />
          <Select
            label="Желаемая вещь"
            data={LOOT_CATEGORIES.map((category) => ({
              value: category.value,
              label: category.label,
            }))}
            value={params.category}
            onChange={(value) => value && set({ category: value })}
            allowDeselect={false}
            checkIconPosition="right"
            maxDropdownHeight={280}
            classNames={{ label: classes.label }}
          />
        </div>
      )}

      {isEncounter && (
        <div className={classes.block}>
          <Group grow align="flex-start" gap="sm">
            <NumberInput
              label="Игроков"
              value={params.players}
              onChange={(value) =>
                set({ players: Math.min(8, Math.max(1, Number(value) || 1)) })
              }
              min={1}
              max={8}
              clampBehavior="strict"
              allowDecimal={false}
              inputMode="numeric"
              classNames={{ label: classes.label }}
            />
            <NumberInput
              label="Союзных NPC"
              value={params.allies}
              onChange={(value) =>
                set({ allies: Math.min(6, Math.max(0, Number(value) || 0)) })
              }
              min={0}
              max={6}
              clampBehavior="strict"
              allowDecimal={false}
              inputMode="numeric"
              classNames={{ label: classes.label }}
            />
          </Group>

          <Select
            label="Монстров"
            description="Авто — ровно по числу игроков"
            data={MONSTER_COUNTS}
            value={
              params.monsterCount === 'auto'
                ? 'auto'
                : String(params.monsterCount)
            }
            onChange={(value) =>
              value &&
              set({
                monsterCount: value === 'auto' ? 'auto' : Number(value),
              })
            }
            allowDeselect={false}
            checkIconPosition="right"
            maxDropdownHeight={280}
            classNames={{ label: classes.label, description: classes.hint }}
          />

          <Select
            label="Сложность"
            data={difficultyOptions}
            value={params.difficulty}
            onChange={(value) => value && set({ difficulty: value })}
            allowDeselect={false}
            checkIconPosition="right"
            maxDropdownHeight={280}
            classNames={{ label: classes.label }}
            renderOption={({ option }) => (
              <Group gap={8} wrap="nowrap">
                <span
                  aria-hidden="true"
                  style={{
                    width: 8,
                    height: 8,
                    borderRadius: 999,
                    background: DOT_COLORS[option.value] ?? DOT_COLORS.any,
                    flex: 'none',
                  }}
                />
                <Text size="sm">{option.label}</Text>
              </Group>
            )}
          />
        </div>
      )}

      <div className={classes.action}>
        <Button
          size="lg"
          h={44}
          fullWidth
          leftSection={<IconSparkles size={19} stroke={1.75} />}
          onClick={onGenerate}
        >
          Сгенерировать
        </Button>
        <Text className={classes.summary}>{summaryParts.join(' · ')}</Text>
      </div>
    </Paper>
  );
}
