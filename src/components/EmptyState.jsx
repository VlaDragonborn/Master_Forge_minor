import { Button, Text, ThemeIcon, Title } from '@mantine/core';
import classes from './EmptyState.module.css';

export default function EmptyState({
  icon: Icon,
  title,
  text,
  actionLabel,
  onAction,
  actionVariant = 'default',
  className = '',
}) {
  return (
    <div className={`${classes.empty} ${className}`.trim()}>
      {Icon && (
        <ThemeIcon variant="light" color="brass" size={44} radius="xl" className={classes.icon}>
          <Icon size={22} stroke={1.75} aria-hidden="true" />
        </ThemeIcon>
      )}
      <Title order={3} className={classes.title}>
        {title}
      </Title>
      <Text className={classes.text}>{text}</Text>
      {actionLabel && onAction && (
        <Button variant={actionVariant} mt="sm" onClick={onAction}>
          {actionLabel}
        </Button>
      )}
    </div>
  );
}
