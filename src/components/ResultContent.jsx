import { Badge, Group, Text, Title } from '@mantine/core';
import SectionBlock from './SectionBlock.jsx';
import EncounterTable from './EncounterTable.jsx';
import MechanicsPanel from './MechanicsPanel.jsx';
import classes from './ResultContent.module.css';

const TYPE_FALLBACK = {
  npc: 'NPC',
  event: 'Событие',
  loot: 'Лут',
  encounter: 'Бой',
};

export default function ResultContent({ result, note, showNote = true, showHeading = true }) {
  if (!result) return null;
  const badges = Array.isArray(result.badges) ? result.badges : [];
  const sections = Array.isArray(result.sections) ? result.sections : [];
  const typeLabel = result.typeLabel ?? TYPE_FALLBACK[result.type] ?? 'Карточка';
  const visibleNote = note ?? result.note;

  return (
    <div className={classes.content}>
      {showHeading ? (
        <>
          <Group gap={6} className={classes.badges}>
            <Badge
              variant="outline"
              styles={{
                root: {
                  color: 'var(--dm-parchment-accent)',
                  borderColor: 'var(--dm-parchment-accent)',
                  background: 'transparent',
                },
              }}
            >
              {typeLabel}
            </Badge>
            {badges.map((badge, index) => (
              <Badge
                key={`${badge}-${index}`}
                variant="outline"
                styles={{
                  root: {
                    color: 'var(--dm-parchment-muted)',
                    borderColor: 'var(--dm-parchment-line)',
                    background: 'transparent',
                  },
                }}
              >
                {badge}
              </Badge>
            ))}
          </Group>

          <Title order={2} className={classes.title}>
            {result.title || 'Без названия'}
          </Title>
          {result.subtitle && <Text className={classes.subtitle}>{result.subtitle}</Text>}

          <div className={classes.ornament} aria-hidden="true">
            <span />
            <i />
            <span />
          </div>
        </>
      ) : null}

      <div className={classes.sections}>
        {sections.map((section, index) => (
          <SectionBlock
            key={`${section.label}-${index}`}
            label={section.label}
            text={section.text}
            items={section.items}
          />
        ))}
      </div>

      {result.table && <EncounterTable table={result.table} />}
      <MechanicsPanel mechanics={result.mechanics} />

      {showNote && visibleNote ? (
        <div className={classes.note}>
          <Text className={classes.noteLabel}>Заметка</Text>
          <Text className={classes.noteText}>{visibleNote}</Text>
        </div>
      ) : null}
    </div>
  );
}
