import { Button, Text, Textarea, TextInput } from '@mantine/core';
import { IconCheck } from '@tabler/icons-react';
import classes from './ItemEditor.module.css';

export default function ItemEditor({
  title,
  note,
  onTitle,
  onNote,
  onSave,
  saving,
  dirty,
  error,
}) {
  const titleValid = title.trim().length >= 1 && title.trim().length <= 200;
  const noteValid = note.length <= 2000;
  return (
    <section className={classes.editor} aria-label="Название и заметка">
      <Text className={classes.label}>Название и заметка</Text>
      <TextInput
        label="Название"
        value={title}
        onChange={(event) => onTitle(event.currentTarget.value)}
        maxLength={200}
        error={title.trim().length === 0 ? 'Название не может быть пустым' : undefined}
        classNames={{ label: classes.fieldLabel, input: classes.input }}
      />
      <Textarea
        label="Заметка"
        value={note}
        onChange={(event) => onNote(event.currentTarget.value)}
        autosize
        minRows={3}
        maxRows={8}
        maxLength={2000}
        description={`${note.length}/2000`}
        error={!noteValid ? 'Заметка длиннее 2000 символов' : undefined}
        classNames={{
          label: classes.fieldLabel,
          input: classes.input,
          description: classes.counter,
        }}
      />
      {error && <Text className={classes.error}>{error}</Text>}
      <div className={classes.actions}>
        <Button
          onClick={onSave}
          loading={saving}
          disabled={!dirty || !titleValid || !noteValid || saving}
          leftSection={<IconCheck size={17} stroke={1.75} />}
        >
          Сохранить изменения
        </Button>
      </div>
    </section>
  );
}
