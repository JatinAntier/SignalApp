// ─── FILE: src/components/SafetyNumberView.js ──────────────────────────────────

/**
 * Safety number display component for E2EE fingerprint verification.
 * Displays 60-digit number in groups of 5 with optional QR code representation.
 * @module components/SafetyNumberView
 */

import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import QRCode from 'react-native-qrcode-svg';

import { SPACING, SIZING, THEME } from '../constants/ui';
import useTheme from '../hooks/useTheme';

/**
 * Fingerprint display for E2EE verification.
 * @param {Object} props
 * @param {string} props.safetyNumber - 60-digit safety number string
 * @param {string} props.qrPayload - Base64 QR payload for scanning
 * @returns {JSX.Element} Safety number view
 */
export const SafetyNumberView = ({ safetyNumber, qrPayload }) => {
  const { colors, isDarkMode } = useTheme();

  return (
    <View style={styles.container}>
      {qrPayload && (
        <View style={[styles.qrContainer, { backgroundColor: '#FFFFFF', padding: SPACING.L, borderRadius: SIZING.RADIUS_M }]}>
          <QRCode value={qrPayload} size={SIZING.ICON_XL || 200} color={isDarkMode ? '#000000' : '#000000'} backgroundColor="#FFFFFF" />
        </View>
      )}
      <View style={styles.numberContainer}>
        {safetyNumber ? (
          <Text style={[styles.number, { color: colors.textPrimary }]}>{safetyNumber}</Text>
        ) : (
          <Text style={[styles.placeholder, { color: colors.textSecondary }]}>
            Verify this safety number with your contact.
          </Text>
        )}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    marginVertical: SPACING.XL,
  },
  qrContainer: {
    marginBottom: SPACING.XL,
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
  },
  numberContainer: {
    paddingHorizontal: SPACING.XL,
    alignItems: 'center',
  },
  number: {
    fontSize: SIZING.FONT_L,
    lineHeight: 32,
    textAlign: 'center',
    letterSpacing: 2,
    fontWeight: '500',
  },
  placeholder: {
    fontSize: SIZING.FONT_S,
    textAlign: 'center',
  },
});

export default SafetyNumberView;
