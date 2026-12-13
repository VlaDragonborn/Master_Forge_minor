import { useMediaQuery } from '@mantine/hooks';
import { Notifications } from '@mantine/notifications';

export default function AppNotifications() {
  const isMobile = useMediaQuery('(max-width: 559px)') ?? false;
  return (
    <Notifications
      position={isMobile ? 'bottom-center' : 'bottom-right'}
      autoClose={2600}
      limit={3}
      pauseResetOnHover="notification"
      zIndex={400}
    />
  );
}
