import { Button, Text } from '@mantine/core';
import { IconRefresh } from '@tabler/icons-react';
import classes from './StaleNotice.module.css';

export default function StaleNotice({ onRegenerate }) {
  return (
    <div className={classes.notice} role="status">
      <div className={classes.copy}>
        <Text className={classes.title}>Параметры изменились</Text>
        <Text className={classes.text}>
          Карточка собрана по прежним настройкам. Сгенерируй заново, чтобы применить новые.
        </Text>
      </div>
      <Button
        variant="default"
        size="sm"
        leftSection={<IconRefresh size={16} stroke={1.75} />}
        onClick={onRegenerate}
        className={classes.button}
      >
        Сгенерировать заново
      </Button>
    </div>
  );
}
