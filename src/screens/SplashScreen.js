// ─── FILE: src/screens/SplashScreen.js ──────────────────────────────────

/**
 * App splash screen: handles bootstrap logic, identity key loading,
 * and navigation to home/login screens.
 * @module screens/SplashScreen
 */

import React, { useEffect } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { useDispatch, useSelector } from 'react-redux';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';

import { UI, SIZING, THEME } from '../constants/ui';
import useTheme from '../hooks/useTheme';
import { getIsRegistered } from '../store/auth/authSelectors';
import { loadPrivateKeys } from '../store/auth/authSagas';
import SignalStore from '../crypto/SignalStore';

/**
 * Splash screen with bootstrap logic for Signal identity.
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
      // Mock loading delay
      await new Promise(resolve => setTimeout(resolve, 2000));

      if (isRegistered) {
        // Load identity keys from Keychain for protocol operations
        // const keys = yield call(loadPrivateKeys); // This is a saga generator call simulation
        navigation.replace('Home');
      } else {
        navigation.replace('Login');
      }
    };
    bootstrap();
  }, [isRegistered, navigation]);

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
