// ─── FILE: src/screens/SafetyNumberScreen.js ──────────────────────────────────

/**
 * Safety number verification screen: displays 60-digit fingerprint and QR code.
 * Handles manual verification toggle.
 * @module screens/SafetyNumberScreen
 */

import React, { useState, useEffect } from 'react';
import { StyleSheet, Text, View, ScrollView } from 'react-native';
import { useSelector } from 'react-redux';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';

import { UI, SPACING, SIZING, THEME } from '../constants/ui';
import useTheme from '../hooks/useTheme';
import { useAuth } from '../hooks/useAuth';
import Header from '../components/Header';
import SafetyNumberView from '../components/SafetyNumberView';
import Button from '../components/Button';
import SafetyNumbers from '../crypto/SafetyNumbers';
import SignalStore from '../crypto/SignalStore';

/**
 * Screen for E2EE safety number (fingerprint) verification.
 * @param {Object} props
 * @param {Object} props.route - Navigation route prop
 * @param {Object} props.navigation - Navigation prop
 * @returns {JSX.Element} Safety number verification screen
 */
export const SafetyNumberScreen = ({ route, navigation }) => {
  const { contactUUID } = route.params;
  const { colors } = useTheme();
  const { uuid: ownUuid } = useAuth();
  const [safetyNumber, setSafetyNumber] = useState('');
  const [qrPayload, setQrPayload] = useState('');

  useEffect(() => {
    const generateNumber = async () => {
      try {
        const localIdentity = await SignalStore.getIdentityKeyPair();
        const remoteIdentityBase64 = await SignalStore.getIdentity(contactUUID);

        if (remoteIdentityBase64) {
          const remoteIdentity = Buffer.from(remoteIdentityBase64, 'base64');
          const number = SafetyNumbers.generate(
            localIdentity.publicKey,
            ownUuid,
            remoteIdentity,
            contactUUID
          );
          setSafetyNumber(SafetyNumbers.format(number));

          const payload = SafetyNumbers.generateQRPayload(
            localIdentity.publicKey,
            ownUuid,
            remoteIdentity,
            contactUUID
          );
          setQrPayload(payload);
        }
      } catch (error) {
        console.error('Safety number generation failed', error);
      }
    };
    generateNumber();
  }, [contactUUID, ownUuid]);

  return (
    <View style={[styles.container, { backgroundColor: colors.bgPrimary }]}>
      <Header title="Safety Number" onBack={() => navigation.goBack()} />
      <ScrollView contentContainerStyle={styles.content}>
        <Icon name="shield-check" size={80} color={THEME.PRIMARY} />
        <Text style={[styles.title, { color: colors.textPrimary }]}>Verify Safety Number</Text>
        <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
          To verify that messages with this contact are end-to-end encrypted, compare the number below with their device.
        </Text>
        <SafetyNumberView safetyNumber={safetyNumber} qrPayload={qrPayload} />
        <View style={styles.footer}>
          <Text style={[styles.helpText, { color: colors.textSecondary }]}>
            If the numbers match, you can be sure that nobody else can read your messages.
          </Text>
          <Button
            title="Mark as Verified"
            onPress={() => navigation.goBack()}
            variant="ghost"
          />
        </View>
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    padding: SPACING.XL,
    alignItems: 'center',
    paddingBottom: SPACING.XXL,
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
    lineHeight: 22,
    paddingHorizontal: SPACING.M,
  },
  footer: {
    width: '100%',
    marginTop: SPACING.XXL,
    alignItems: 'center',
  },
  helpText: {
    fontSize: SIZING.FONT_S,
    textAlign: 'center',
    marginBottom: SPACING.XL,
    lineHeight: 20,
  },
});

export default SafetyNumberScreen;
