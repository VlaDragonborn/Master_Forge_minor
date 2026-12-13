import { Button, Group, Modal, Text, Title } from '@mantine/core';
import classes from './ConfirmModal.module.css';

export default function ConfirmDeleteModal({
  opened,
  title,
  loading = false,
  onCancel,
  onConfirm,
}) {
  return (
    <Modal
      opened={opened}
      onClose={onCancel}
      title={
        <Title order={3} className={classes.title}>
          Удалить карточку?
        </Title>
      }
      size={420}
      centered
      closeButtonProps={{ 'aria-label': 'Отменить удаление' }}
      classNames={{ content: classes.content, header: classes.header, body: classes.body }}
    >
      <Text className={classes.text}>
        «{title}» исчезнет из коллекции. Это действие нельзя отменить.
      </Text>
      <Group justify="flex-end" gap="sm" mt="lg">
        <Button variant="default" onClick={onCancel} disabled={loading}>
          Отмена
        </Button>
        <Button variant="outline" color="oxblood" onClick={onConfirm} loading={loading}>
          Удалить
        </Button>
      </Group>
    </Modal>
  );
}
