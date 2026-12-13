import { Button, Group, Modal, Text, Title } from '@mantine/core';
import classes from './ConfirmModal.module.css';

export default function ConfirmDiscardModal({ opened, onCancel, onConfirm }) {
  return (
    <Modal
      opened={opened}
      onClose={onCancel}
      title={
        <Title order={3} className={classes.title}>
          Закрыть без сохранения?
        </Title>
      }
      size={420}
      centered
      zIndex={400}
      closeButtonProps={{ 'aria-label': 'Продолжить редактирование' }}
      classNames={{ content: classes.content, header: classes.header, body: classes.body }}
    >
      <Text className={classes.text}>
        Название или заметка изменены. Несохранённые правки пропадут.
      </Text>
      <Group justify="flex-end" gap="sm" mt="lg">
        <Button variant="default" onClick={onCancel}>
          Продолжить
        </Button>
        <Button variant="outline" color="oxblood" onClick={onConfirm}>
          Закрыть без сохранения
        </Button>
      </Group>
    </Modal>
  );
}
