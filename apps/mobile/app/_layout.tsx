import { QueryClientProvider } from '@tanstack/react-query';
import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';

import { queryClient } from '../src/core/query/query-client';
import { fontAssets } from '../src/core/theme/fonts';
import { theme } from '../src/core/theme/theme';

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts(fontAssets);

  // Si la carga falla se muestra la app con la fuente del sistema.
  if (!fontsLoaded && !fontError) return null;

  return (
    <QueryClientProvider client={queryClient}>
      <Stack
        screenOptions={{
          headerStyle: { backgroundColor: theme.colors.headerBackground },
          headerTintColor: theme.colors.headerText,
          headerTitleStyle: {
            fontFamily: theme.typography.title.fontFamily,
            fontSize: theme.typography.title.fontSize,
            color: theme.colors.headerText,
          },
          headerBackTitleStyle: {
            fontFamily: theme.typography.actionLink.fontFamily,
            fontSize: theme.typography.actionLink.fontSize,
          },
          contentStyle: { backgroundColor: theme.colors.background },
        }}
      >
        <Stack.Screen name="index" options={{ title: 'Lista actual' }} />
        <Stack.Screen name="lists" options={{ title: 'Mis listas' }} />
        <Stack.Screen name="profile" options={{ title: 'Perfil' }} />
        <Stack.Screen name="(auth)/login" options={{ title: 'Iniciar sesión' }} />
        <Stack.Screen name="(auth)/register" options={{ title: 'Registro' }} />
        <Stack.Screen name="(auth)/forgot-password" options={{ title: 'Recuperar contraseña' }} />
      </Stack>
      <StatusBar style="light" />
    </QueryClientProvider>
  );
}
