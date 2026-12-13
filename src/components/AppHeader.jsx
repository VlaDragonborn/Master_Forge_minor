import { Badge, Group, Tabs, Text, Title } from '@mantine/core';
import { IconBooks, IconSparkles } from '@tabler/icons-react';
import BrandMark from './BrandMark.jsx';
import UserMenu from './UserMenu.jsx';
import classes from './AppHeader.module.css';

export default function AppHeader({ view, onView, savedCount, user, onLogout }) {
  return (
    <header className={classes.header}>
      <div className={classes.inner}>
        <Group gap="sm" wrap="nowrap" className={classes.brand}>
          <BrandMark size={46} />
          <div>
            <Title order={1} className={classes.title}>
              Кузница Мастера
            </Title>
            <Text className={classes.sub}>заготовки для мастера · D&amp;D 5e</Text>
          </div>
        </Group>

        <div className={classes.controls}>
          <Tabs
            value={view}
            onChange={(value) => value && onView(value)}
            className={classes.tabs}
            classNames={{ list: classes.tabsList, tab: classes.tab }}
            aria-label="Разделы приложения"
          >
            <Tabs.List>
              <Tabs.Tab
                value="generator"
                leftSection={<IconSparkles size={17} stroke={1.75} aria-hidden="true" />}
              >
                Генератор
              </Tabs.Tab>
              <Tabs.Tab
                value="collection"
                leftSection={<IconBooks size={17} stroke={1.75} aria-hidden="true" />}
                rightSection={
                  <Badge
                    size="sm"
                    aria-label={`Карточек: ${savedCount}`}
                    styles={{
                      root: {
                        color: 'var(--dm-primary)',
                        borderColor: 'var(--dm-primary)',
                        fontVariantNumeric: 'tabular-nums',
                        marginLeft: 2,
                        padding: '0 5px',
                        minWidth: 18,
                        flexShrink: 0,
                      },
                    }}
                  >
                    {savedCount}
                  </Badge>
                }
              >
                Коллекция
              </Tabs.Tab>
            </Tabs.List>
          </Tabs>
          <UserMenu user={user} onLogout={onLogout} />
        </div>
      </div>
    </header>
  );
}
