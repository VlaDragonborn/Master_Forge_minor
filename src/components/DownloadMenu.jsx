import { useRef } from 'react';
import { Button, Menu } from '@mantine/core';
import { IconDownload } from '@tabler/icons-react';
import { downloadCard } from '../lib/cardExport.js';
import { notifyError, notifySuccess } from '../lib/notify.jsx';

// Меню «Скачать»: одна secondary-кнопка с двумя пунктами (.md / .txt).
// Четвёртую кнопку в карточку не добавляем — меню покрывает оба формата.
export default function DownloadMenu({ result, size = 'md', height, className }) {
  const anchorRef = useRef(null);

  const run = async (format) => {
    const outcome = await downloadCard(result, format);
    if (outcome.canceled) return;
    if (!outcome.ok) {
      notifyError('Файл не сохранён — попробуйте ещё раз', 'Не удалось скачать');
      return;
    }
    notifySuccess('Скачано');
  };

  return (
    <Menu
      position="bottom-end"
      shadow="md"
      width={190}
      withinPortal
      onClose={() => anchorRef.current?.focus()}
    >
      <Menu.Target>
        <Button
          ref={anchorRef}
          variant="default"
          size={size}
          h={height}
          className={className}
          disabled={!result}
          leftSection={<IconDownload size={size === 'sm' ? 16 : 17} stroke={1.75} />}
          aria-label="Скачать карточку"
          aria-haspopup="menu"
        >
          Скачать
        </Button>
      </Menu.Target>
      <Menu.Dropdown>
        <Menu.Item onClick={() => run('md')}>Скачать .md</Menu.Item>
        <Menu.Item onClick={() => run('txt')}>Скачать .txt</Menu.Item>
      </Menu.Dropdown>
    </Menu>
  );
}
