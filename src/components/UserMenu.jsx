import { useState } from 'react';
import { Avatar, Menu, Text, UnstyledButton } from '@mantine/core';
import { IconChevronDown, IconLogout } from '@tabler/icons-react';
import classes from './UserMenu.module.css';

function initials(name) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  const value = parts
    .slice(0, 2)
    .map((part) => Array.from(part)[0])
    .join('');
  return (value || '?').toLocaleUpperCase('ru');
}

export default function UserMenu({ user, onLogout }) {
  const [loggingOut, setLoggingOut] = useState(false);
  const name = user.displayName || user.username;

  async function handleLogout() {
    if (loggingOut) return;
    setLoggingOut(true);
    try {
      await onLogout();
    } finally {
      setLoggingOut(false);
    }
  }

  return (
    <Menu position="bottom-end" withinPortal shadow="md" width={230}>
      <Menu.Target>
        <UnstyledButton
          className={classes.target}
          aria-label="Меню пользователя"
          title={name}
        >
          <Avatar color="brass" radius="xl" size={32}>
            {initials(name)}
          </Avatar>
          <Text component="span" className={classes.name}>
            {name}
          </Text>
          <IconChevronDown
            size={14}
            className={classes.chevron}
            aria-hidden="true"
          />
        </UnstyledButton>
      </Menu.Target>

      <Menu.Dropdown>
        <Menu.Label>
          <Text size="sm" fw={600} className={classes.menuName}>
            {name}
          </Text>
          {user.displayName && (
            <Text size="xs" c="dimmed">
              @{user.username}
            </Text>
          )}
        </Menu.Label>
        <Menu.Divider />
        <Menu.Item
          leftSection={<IconLogout size={16} />}
          onClick={handleLogout}
          disabled={loggingOut}
          color="red"
        >
          {loggingOut ? 'Выходим…' : 'Выйти'}
        </Menu.Item>
      </Menu.Dropdown>
    </Menu>
  );
}
