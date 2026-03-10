// ─── FILE: src/screens/LoginScreen.js ──────────────────────────────────

/**
 * Account registration screen: handles phone number input and registration start.
 * @module screens/LoginScreen
 */

import React, { useState } from 'react';
import { StyleSheet, Text, View, Image, KeyboardAvoidingView, Platform } from 'react-native';
import { useDispatch, useSelector } from 'react-redux';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';

import { UI, SPACING, SIZING, THEME } from '../constants/ui';
import useTheme from '../hooks/useTheme';
import { useAuth } from '../hooks/useAuth';
import Button from '../components/Button';
import Input from '../components/Input';

/**
 * Login screen for phone number entry.
 * @param {Object} props
 * @param {Object} props.navigation - Navigation prop
 * @returns {JSX.Element} Login screen view
 */
export const LoginScreen = ({ navigation }) => {
  const { colors } = useTheme();
  const { isLoading, error, requestOtp } = useAuth();
  const [phoneNumber, setPhoneNumber] = useState('');

  const handleNext = async () => {
    if (phoneNumber.trim()) {
      requestOtp(phoneNumber.trim());
      console.log("Requesting for otp----")
      navigation.navigate('Verify', { phone: phoneNumber.trim() });
    }
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      style={[styles.container, { backgroundColor: colors.bgPrimary }]}
    >
      <View style={styles.header}>
        <Icon name="message-lock" size={60} color={THEME.PRIMARY} />
        <Text style={[styles.title, { color: colors.textPrimary }]}>Welcome to Signal</Text>
        <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
          Enter your phone number to get started.
        </Text>
      </View>
      <View style={styles.form}>
        <Input
          label="Phone Number"
          placeholder="+1 555 555 5555"
          value={phoneNumber}
          onChangeText={setPhoneNumber}
          keyboardType="phone-pad"
        />
        {error && <Text style={[styles.error, { color: THEME.DANGER }]}>{error}</Text>}
        <Button
          title="Continue"
          onPress={handleNext}
          loading={isLoading}
          disabled={!phoneNumber.trim()}
        />
      </View>
      <View style={styles.footer}>
        <Text style={[styles.footerText, { color: colors.textSecondary }]}>
          Signal will send an SMS to verify your number. Carrier rates may apply.
        </Text>
      </View>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: SPACING.XL,
    justifyContent: 'center',
  },
  header: {
    alignItems: 'center',
    marginBottom: SPACING.XXL,
  },
  title: {
    fontSize: SIZING.FONT_XL,
    fontWeight: 'bold',
    marginTop: SPACING.L,
  },
  subtitle: {
    fontSize: SIZING.FONT_M,
    textAlign: 'center',
    marginTop: SPACING.S,
  },
  form: {
    width: '100%',
    marginBottom: SPACING.XXL,
  },
  error: {
    fontSize: SIZING.FONT_S,
    marginBottom: SPACING.M,
    textAlign: 'center',
  },
  footer: {
    paddingHorizontal: SPACING.L,
  },
  footerText: {
    fontSize: SIZING.FONT_XS,
    textAlign: 'center',
    lineHeight: 18,
  },
});

export default LoginScreen;
