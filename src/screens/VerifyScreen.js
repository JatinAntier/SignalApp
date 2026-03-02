// ─── FILE: src/screens/VerifyScreen.js ──────────────────────────────────

/**
 * Account verification screen: handles SMS OTP input and registration completion.
 * Triggers cryptographic key generation on success.
 * @module screens/VerifyScreen
 */

import React, { useState, useEffect } from 'react';
import { StyleSheet, Text, View, KeyboardAvoidingView, Platform, ActivityIndicator } from 'react-native';
import { useSelector } from 'react-redux';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';

import { UI, SPACING, SIZING, THEME } from '../constants/ui';
import useTheme from '../hooks/useTheme';
import { useAuth } from '../hooks/useAuth';
import Button from '../components/Button';
import Input from '../components/Input';
import Header from '../components/Header';

/**
 * Verification screen for SMS code entry.
 * @param {Object} props
 * @param {Object} props.route - Navigation route prop
 * @param {Object} props.navigation - Navigation prop
 * @returns {JSX.Element} Verify screen view
 */
export const VerifyScreen = ({ route, navigation }) => {
  const { phone } = route.params;
  const { colors } = useTheme();
  const { isRegistered, isLoading, error, verifyOtp, finishRegistration } = useAuth();
  const [code, setCode] = useState('');

  useEffect(() => {
    if (isRegistered) {
      navigation.replace('Home');
    }
  }, [isRegistered, navigation]);

  const handleVerify = () => {
    if (code.length === 6) {
      verifyOtp(phone, code);
    }
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.bgPrimary }]}>
      <Header title="Verify your number" onBack={() => navigation.goBack()} />
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.content}
      >
        <Icon name="email-check-outline" size={60} color={THEME.PRIMARY} />
        <Text style={[styles.title, { color: colors.textPrimary }]}>Enter code</Text>
        <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
          We sent an SMS with a 6-digit code to {phone}.
        </Text>
        <View style={styles.form}>
          <Input
            placeholder="000000"
            value={code}
            onChangeText={setCode}
            keyboardType="numeric"
            maxLength={6}
          />
          {isLoading && (
            <View style={styles.loadingContainer}>
              <ActivityIndicator size="small" color={THEME.PRIMARY} />
              <Text style={[styles.loadingText, { color: colors.textSecondary }]}>
                Generating secure identity keys...
              </Text>
            </View>
          )}
          {error && <Text style={[styles.error, { color: THEME.DANGER }]}>{error}</Text>}
          <Button
            title="Verify & Continue"
            onPress={handleVerify}
            loading={isLoading}
            disabled={code.length !== 6}
          />
        </View>
        <Button
          title="Resend code"
          variant="ghost"
          onPress={() => console.log('Resend OTP')}
          disabled={isLoading}
        />
      </KeyboardAvoidingView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    padding: SPACING.XL,
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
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
    marginBottom: SPACING.XXL,
  },
  form: {
    width: '100%',
    marginBottom: SPACING.L,
  },
  loadingContainer: {
    alignItems: 'center',
    marginVertical: SPACING.M,
  },
  loadingText: {
    fontSize: SIZING.FONT_XS,
    marginTop: SPACING.S,
  },
  error: {
    fontSize: SIZING.FONT_S,
    marginBottom: SPACING.M,
    textAlign: 'center',
  },
});

export default VerifyScreen;
