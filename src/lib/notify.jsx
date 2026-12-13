import { notifications } from '@mantine/notifications';
import { IconAlertTriangle, IconCheck } from '@tabler/icons-react';

const baseStyles = {
  root: {
    backgroundColor: 'var(--dm-surface-raised)',
    border: '1px solid var(--dm-border)',
    color: 'var(--dm-text)',
    fontFamily: '"Golos Text", sans-serif',
    fontSize: 14,
  },
  title: {
    color: 'var(--dm-text)',
    fontWeight: 600,
  },
  description: {
    color: 'var(--dm-text-muted)',
  },
};

export function notifySuccess(message, title) {
  notifications.show({
    title,
    message,
    color: 'brass',
    icon: <IconCheck size={18} stroke={2} />,
    autoClose: 2600,
    styles: {
      ...baseStyles,
      root: {
        ...baseStyles.root,
        borderLeft: '3px solid var(--dm-primary)',
      },
    },
  });
}

export function notifyError(message, title = 'Не удалось выполнить действие') {
  notifications.show({
    title,
    message,
    color: 'oxblood',
    icon: <IconAlertTriangle size={18} stroke={1.75} />,
    autoClose: 2600,
    styles: {
      ...baseStyles,
      root: {
        ...baseStyles.root,
        borderLeft: '3px solid var(--dm-danger)',
      },
    },
  });
}
