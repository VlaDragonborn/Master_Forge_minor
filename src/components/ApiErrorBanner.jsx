import { Alert, Button } from '@mantine/core';
import { IconAlertTriangle, IconRefresh } from '@tabler/icons-react';
import classes from './ApiErrorBanner.module.css';

export default function ApiErrorBanner({ error, onRetry }) {
  if (!error) return null;
  return (
    <Alert
      variant="outline"
      color="oxblood"
      icon={<IconAlertTriangle size={18} stroke={1.75} />}
      title="Коллекция и сохранение недоступны"
      className={classes.banner}
      role="alert"
      classNames={{ title: classes.alertTitle }}
    >
      <div className={classes.body}>
        <span>
          {error}. Генерация при этом работает — сервер можно перезапустить и повторить.
        </span>
        <Button
          variant="default"
          size="xs"
          leftSection={<IconRefresh size={15} stroke={1.75} />}
          onClick={onRetry}
        >
          Повторить
        </Button>
      </div>
    </Alert>
  );
}
