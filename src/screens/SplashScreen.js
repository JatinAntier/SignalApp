// ─── FILE: src/screens/SplashScreen.js ──────────────────────────────────

/**
 * App splash screen: handles bootstrap logic, identity key loading,
 * and navigation to home/login screens.
 * @module screens/SplashScreen
 */

import React, { useEffect } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { useDispatch, useSelector } from 'react-redux';
import AsyncStorage from '@react-native-async-storage/async-storage';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';

import { UI, SIZING, THEME } from '../constants/ui';
import useTheme from '../hooks/useTheme';
import { getIsRegistered } from '../store/auth/authSelectors';
import { setRegistered } from '../store/auth/authSlice';
import ApiClient from '../api/ApiClient';

/**
 * Splash screen with bootstrap logic for Signal identity.
 * Restores persisted auth state from AsyncStorage before navigating.
 * @param {Object} props
 * @param {Object} props.navigation - Navigation prop
 * @returns {JSX.Element} Splash view
 */
export const SplashScreen = ({ navigation }) => {
  const { colors } = useTheme();
  const isRegistered = useSelector(getIsRegistered);
  const dispatch = useDispatch();

  useEffect(() => {
    const bootstrap = async () => {
      try {
        // Try to restore auth state from AsyncStorage
        const savedAuth = await AsyncStorage.getItem('auth_state');
        if (savedAuth) {
          const parsed = JSON.parse(savedAuth);
          console.log('[Splash] 🔄 Restored auth state from storage:', parsed.uuid);
          if (parsed.isRegistered) {
            console.log('[Splash] whats inside the isregistered state--------------------------------', parsed.isRegistered);

            // Restore credentials for API calls
            if (parsed.uuid && parsed.password) {
              ApiClient.setCredentials(parsed.uuid, parsed.password);
            }
            // Restore Redux state
            dispatch(setRegistered({
              uuid: parsed.uuid,
              deviceId: parsed.deviceId || 1,
              registrationId: parsed.registrationId,
            }));
            await new Promise(resolve => setTimeout(resolve, 1000));
            navigation.replace('Home');
            return;
          }
        }
      } catch (err) {
        console.warn('[Splash] ⚠️ Failed to restore auth state:', err.message);
      }

      // No saved state — go to Login
      await new Promise(resolve => setTimeout(resolve, 2000));
      if (isRegistered) {
        navigation.replace('Home');
      } else {
        navigation.replace('Login');
      }
    };
    bootstrap();
  }, []);

  return (
    <View style={[styles.container, { backgroundColor: colors.bgPrimary }]}>
      <Icon name="message-lock" size={80} color={THEME.PRIMARY} />
      <Text style={[styles.title, { color: colors.textPrimary }]}>Signal Demo</Text>
      <ActivityIndicator size="large" color={THEME.PRIMARY} style={styles.loader} />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    fontSize: SIZING.FONT_XL || 24,
    fontWeight: 'bold',
    marginTop: SIZING.PADDING_L || 20,
  },
  loader: {
    marginTop: SIZING.PADDING_XL || 40,
  },
});

export default SplashScreen;
