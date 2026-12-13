import { useEffect, useState } from 'react';
import { Badge, Button, Group, Modal, Text } from '@mantine/core';
import { useMediaQuery } from '@mantine/hooks';
import {
  IconCopy,
  IconFiles,
  IconTrash,
} from '@tabler/icons-react';
import { TYPE_LABELS } from '../data/meta.js';
import ResultContent from './ResultContent.jsx';
import ItemEditor from './ItemEditor.jsx';
import ConfirmDiscardModal from './ConfirmDiscardModal.jsx';
import DownloadMenu from './DownloadMenu.jsx';
import classes from './ItemModal.module.css';

function normalizeItem(item) {
  const content = item?.content ?? {};
  return {
    ...content,
    type: item.type,
    typeLabel: content.typeLabel ?? TYPE_LABELS[item.type] ?? item.type,
    title: item.title ?? content.title,
    subtitle: content.subtitle ?? item.subtitle,
  };
}

export default function ItemModal({
  item,
  onClose,
  onCopy,
  onUpdate,
  onDelete,
  onDuplicate,
}) {
  const isMobile = useMediaQuery('(max-width: 559px)') ?? false;
  const [title, setTitle] = useState(item.title);
  const [note, setNote] = useState(item.content?.note ?? '');
  const [original, setOriginal] = useState({
    title: item.title,
    note: item.content?.note ?? '',
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [discardOpen, setDiscardOpen] = useState(false);

  useEffect(() => {
    const nextTitle = item.title;
    const nextNote = item.content?.note ?? '';
    setTitle(nextTitle);
    setNote(nextNote);
    setOriginal({ title: nextTitle, note: nextNote });
    setSaving(false);
    setError('');
    setDiscardOpen(false);
  }, [item.id]);

  const dirty = title !== original.title || note !== original.note;

  const requestClose = () => {
    if (dirty) {
      setDiscardOpen(true);
      return;
    }
    onClose();
  };

  const handleSave = async () => {
    if (saving) return;
    if (!title.trim() || title.trim().length > 200 || note.length > 2000) {
      setError('Проверь длину названия и заметки');
      return;
    }
    setSaving(true);
    setError('');
    try {
      await onUpdate(item.id, { title: title.trim(), note });
      const next = { title: title.trim(), note };
      setTitle(next.title);
      setOriginal(next);
    } catch (err) {
      setError(err.message || 'Не удалось сохранить изменения');
    } finally {
      setSaving(false);
    }
  };

  const display = normalizeItem(item);

  return (
    <>
      <Modal
        opened
        onClose={requestClose}
        title={item.title}
        size={720}
        fullScreen={isMobile}
        closeButtonProps={{ 'aria-label': 'Закрыть карточку' }}
        classNames={{
          content: classes.content,
          header: classes.header,
          title: classes.titleWrap,
          body: classes.body,
          close: classes.close,
        }}
      >
        <div className={classes.scroll}>
          <Group gap={6} className={classes.badges}>
            <Badge
              variant="outline"
              styles={{
                root: {
                  color: 'var(--dm-parchment-accent)',
                  borderColor: 'var(--dm-parchment-accent)',
                },
              }}
            >
              {TYPE_LABELS[item.type] ?? item.type}
            </Badge>
            {(display.badges ?? []).map((badge, index) => (
              <Badge
                key={`${badge}-${index}`}
                variant="outline"
                styles={{
                  root: {
                    color: 'var(--dm-parchment-muted)',
                    borderColor: 'var(--dm-parchment-line)',
                  },
                }}
              >
                {badge}
              </Badge>
            ))}
            {!(display.badges ?? []).includes(item.ruleset) && (
              <Badge
                variant="outline"
                styles={{
                  root: {
                    color: 'var(--dm-parchment-muted)',
                    borderColor: 'var(--dm-parchment-line)',
                  },
                }}
              >
                {item.ruleset}
              </Badge>
            )}
          </Group>
          <ResultContent result={display} showNote={false} showHeading={false} />

          <ItemEditor
            title={title}
            note={note}
            onTitle={setTitle}
            onNote={setNote}
            onSave={handleSave}
            saving={saving}
            dirty={dirty}
            error={error}
          />

          <div className={classes.toolbar}>
            <Group gap={8}>
              <Button
                variant="default"
                size="sm"
                leftSection={<IconCopy size={16} stroke={1.75} />}
                onClick={() => onCopy(display)}
                className={classes.paperButton}
              >
                Скопировать текст
              </Button>
              <DownloadMenu
                result={display}
                size="sm"
                className={classes.paperButton}
              />
              <Button
                variant="default"
                size="sm"
                leftSection={<IconFiles size={16} stroke={1.75} />}
                onClick={() => onDuplicate(item)}
                className={classes.paperButton}
              >
                Дублировать
              </Button>
            </Group>
            <Button
              variant="outline"
              color="oxblood"
              size="sm"
              leftSection={<IconTrash size={16} stroke={1.75} />}
              onClick={() => onDelete(item)}
              className={classes.danger}
            >
              Удалить
            </Button>
          </div>
          <Text className={classes.shortcut}>Esc — закрыть · Tab — перейти по элементам</Text>
        </div>
      </Modal>

      <ConfirmDiscardModal
        opened={discardOpen}
        onCancel={() => setDiscardOpen(false)}
        onConfirm={() => {
          setDiscardOpen(false);
          onClose();
        }}
      />
    </>
  );
}
