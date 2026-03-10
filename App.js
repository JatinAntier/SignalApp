/**
 * Root App component: wires together Redux providers, navigation,
 * and initial theme/database setup.
 */

import React, { useEffect, useState } from 'react';
import { Provider } from 'react-redux';
import { NavigationContainer } from '@react-navigation/native';
import { createStackNavigator } from '@react-navigation/stack';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import store from './src/store';
import Database from './src/db/Database';
import { HomeScreen } from './src/screens/HomeScreen';
import { ChatScreen } from './src/screens/ChatScreen';
import { LoginScreen } from './src/screens/LoginScreen';
import { VerifyScreen } from './src/screens/VerifyScreen';
import { SplashScreen } from './src/screens/SplashScreen';
import { SettingsScreen } from './src/screens/SettingsScreen';
import { ProfileScreen } from './src/screens/ProfileScreen';
import { GroupCreateScreen } from './src/screens/GroupCreateScreen';
import { GroupDetailScreen } from './src/screens/GroupDetailScreen';
import { SafetyNumberScreen } from './src/screens/SafetyNumberScreen';
import { NewChatScreen } from './src/screens/NewChatScreen';

const Stack = createStackNavigator();

/**
 * Root wrapper and navigation structure.
 * @returns {JSX.Element} App root
 */
const App = () => {
  const [isDbReady, setIsDbReady] = useState(false);

  useEffect(() => {
    const initDb = async () => {
      try {
        console.log('[App] Starting database initialization...');
        await Database.openDatabase();
        console.log('[App] Database initialized successfully');
        setIsDbReady(true);
      } catch (error) {
        console.error('[App] Failed to initialize database', error);
        // Still allow app to proceed even if DB fails
        setIsDbReady(true);
      }
    };
    initDb();
  }, []);

  if (!isDbReady) {
    return null; // Database initialization in progress
  }

  return (
    <Provider store={store}>
      <SafeAreaProvider>
        <NavigationContainer>
          <Stack.Navigator initialRouteName="Splash" screenOptions={{ headerShown: false }}>
            <Stack.Screen name="Splash" component={SplashScreen} />
            <Stack.Screen name="Login" component={LoginScreen} />
            <Stack.Screen name="Verify" component={VerifyScreen} />
            <Stack.Screen name="Home" component={HomeScreen} />
            <Stack.Screen name="Chat" component={ChatScreen} />
            <Stack.Screen name="Settings" component={SettingsScreen} />
            <Stack.Screen name="Profile" component={ProfileScreen} />
            <Stack.Screen name="GroupCreate" component={GroupCreateScreen} />
            <Stack.Screen name="GroupDetail" component={GroupDetailScreen} />
            <Stack.Screen name="SafetyNumber" component={SafetyNumberScreen} />
            <Stack.Screen name="NewChat" component={NewChatScreen} />
          </Stack.Navigator>
        </NavigationContainer>
      </SafeAreaProvider>
    </Provider>
  );
};

export default App;
