import React from 'react';
import { createRoot } from 'react-dom/client';
import { MantineProvider } from '@mantine/core';
import '@mantine/core/styles.css';
import '@mantine/notifications/styles.css';
import '@fontsource/cormorant-garamond/cyrillic-600.css';
import '@fontsource/cormorant-garamond/latin-600.css';
import '@fontsource/lora/cyrillic-400.css';
import '@fontsource/lora/latin-400.css';
import '@fontsource/lora/cyrillic-400-italic.css';
import '@fontsource/lora/latin-400-italic.css';
import '@fontsource/golos-text/cyrillic-400.css';
import '@fontsource/golos-text/latin-400.css';
import '@fontsource/golos-text/cyrillic-600.css';
import '@fontsource/golos-text/latin-600.css';
import App from './App.jsx';
import AppNotifications from './components/AppNotifications.jsx';
import { AuthProvider } from './auth/AuthProvider.jsx';
import { theme, cssVariablesResolver } from './theme.js';
import './styles.css';

createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <MantineProvider
      theme={theme}
      defaultColorScheme="dark"
      forceColorScheme="dark"
      cssVariablesResolver={cssVariablesResolver}
    >
      <AuthProvider>
        <AppNotifications />
        <App />
      </AuthProvider>
    </MantineProvider>
  </React.StrictMode>
);
