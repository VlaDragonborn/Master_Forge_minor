import { Badge, Button, Card, Group, Text } from '@mantine/core';
import { IconNote, IconTrash } from '@tabler/icons-react';
import { TYPE_LABELS } from '../data/meta.js';
import { formatDateRu } from '../lib/text.js';
import DifficultyBadge, { difficultyValueFromLabel } from './DifficultyBadge.jsx';
import classes from './CollectionCard.module.css';

export default function CollectionCard({ item, onOpen, onDelete }) {
  const date = formatDateRu(item.createdAt);
  const note = item.content?.note;
  const badges = Array.isArray(item.content?.badges) ? item.content.badges : [];
  const difficultyLabel =
    item.type === 'encounter'
      ? badges.find((badge) => difficultyValueFromLabel(badge)) ?? null
      : null;
  const difficultyValue = difficultyValueFromLabel(difficultyLabel);

  // Клик по карточке открывает модалку. Кнопка «Открыть» остаётся как
  // основной путь с клавиатуры и на тач-устройствах.
  const openFromCard = (event) => {
    // Клик по вложенным кнопкам, ссылкам и полям обрабатывают они сами.
    if (event.target.closest('button, a, input, textarea, select, [role="menuitem"]')) {
      return;
    }
    // Не открывать, если пользователь только что выделял текст.
    const selection = typeof window !== 'undefined' ? window.getSelection() : null;
    if (selection && String(selection).length > 0) return;
    onOpen(item);
  };

  return (
    <Card
      component="article"
      className={classes.card}
      data-type={item.type}
      aria-labelledby={`saved-title-${item.id}`}
      onClick={openFromCard}
    >
      <Group gap={6} className={classes.badges}>
        <Badge
          variant="outline"
          styles={{
            root: { color: 'var(--dm-primary)', borderColor: 'var(--dm-primary)' },
          }}
        >
          {TYPE_LABELS[item.type] ?? item.type}
        </Badge>
        <Badge
          variant="outline"
          styles={{
            root: {
              color: 'var(--dm-text-muted)',
              borderColor: 'var(--dm-border-strong)',
            },
          }}
        >
          {item.ruleset}
        </Badge>
        {difficultyValue ? (
          <DifficultyBadge
            value={difficultyValue}
            ruleset={item.ruleset}
            label={difficultyLabel}
          />
        ) : null}
        {note ? (
          <IconNote
            size={16}
            stroke={1.75}
            className={classes.noteIcon}
            aria-label="Есть заметка"
          />
        ) : null}
      </Group>

      <h3 id={`saved-title-${item.id}`} className={classes.title}>
        {item.title}
      </h3>
      {item.subtitle && <p className={classes.subtitle}>{item.subtitle}</p>}

      <div className={classes.footer}>
        <time dateTime={item.createdAt} className={classes.date}>
          {date}
        </time>
        <div className={classes.actions}>
          <Button variant="default" size="sm" onClick={() => onOpen(item)}>
            Открыть
          </Button>
          <Button
            variant="subtle"
            color="oxblood"
            size="sm"
            leftSection={<IconTrash size={16} stroke={1.75} />}
            onClick={() => onDelete(item)}
            aria-label={`Удалить «${item.title}»`}
          >
            Удалить
          </Button>
        </div>
      </div>
    </Card>
  );
}
