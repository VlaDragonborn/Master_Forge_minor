import { Button, Text } from '@mantine/core';
import {
  IconAlertCircle,
  IconBookmark,
  IconCheck,
  IconCopy,
  IconRefresh,
} from '@tabler/icons-react';
import ResultContent from './ResultContent.jsx';
import StaleNotice from './StaleNotice.jsx';
import DownloadMenu from './DownloadMenu.jsx';
import classes from './ResultSheet.module.css';

export default function ResultSheet({
  result,
  stale,
  saving,
  saved,
  saveError,
  onReroll,
  onCopy,
  onSave,
  onRegenerate,
}) {
  return (
    <article className={`${classes.sheet} dm-rise`}>
      <div className={classes.inner}>
        {stale && <StaleNotice onRegenerate={onRegenerate} />}
        <ResultContent result={result} />

        {saveError && (
          <div className={classes.error} role="alert">
            <IconAlertCircle size={16} stroke={1.75} aria-hidden="true" />
            <Text>{saveError}</Text>
          </div>
        )}

        <div className={classes.actions}>
          <Button
            variant="default"
            leftSection={<IconRefresh size={17} stroke={1.75} />}
            onClick={onReroll}
            disabled={saving}
            className={classes.paperButton}
            h={40}
          >
            Ещё вариант
          </Button>
          <Button
            variant="default"
            leftSection={<IconCopy size={17} stroke={1.75} />}
            onClick={onCopy}
            className={classes.paperButton}
            h={40}
          >
            Скопировать
          </Button>
          <DownloadMenu
            result={result}
            className={classes.paperButton}
            height={40}
          />
          <Button
            className={classes.save}
            leftSection={
              saved ? (
                <IconCheck size={18} stroke={2} />
              ) : (
                <IconBookmark size={17} stroke={1.75} />
              )
            }
            onClick={onSave}
            loading={saving}
            disabled={saved}
            h={40}
          >
            {saved ? 'Сохранено' : saving ? 'Сохраняю…' : 'Сохранить'}
          </Button>
        </div>
      </div>
    </article>
  );
}
