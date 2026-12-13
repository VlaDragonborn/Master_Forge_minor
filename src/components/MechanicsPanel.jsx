import { Paper, Text } from '@mantine/core';
import classes from './MechanicsPanel.module.css';

export default function MechanicsPanel({ mechanics }) {
  if (!mechanics?.lines?.length) return null;
  return (
    <Paper className={classes.panel} aria-label={mechanics.label}>
      <Text className={classes.label}>{mechanics.label}</Text>
      <div className={classes.lines}>
        {mechanics.lines.map((line, index) => (
          <p key={`${line}-${index}`} className={classes.line}>
            {line}
          </p>
        ))}
      </div>
    </Paper>
  );
}
