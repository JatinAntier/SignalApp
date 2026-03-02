// ─── FILE: src/components/Button.js ──────────────────────────────────

/**
 * Standard app button component with multiple style variants.
 * @module components/Button
 */

import React from 'react';
import { ActivityIndicator, StyleSheet, Text, TouchableOpacity } from 'react-native';

import { UI, SPACING, SIZING, THEME } from '../constants/ui';
import useTheme from '../hooks/useTheme';

/**
 * Custom button with primary, secondary, and ghost variants.
 * @param {Object} props
 * @param {string} props.title - Button text
 * @param {Function} props.onPress - Press callback
 * @param {string} [props.variant] - Button variant ('primary', 'secondary', 'ghost')
 * @param {boolean} [props.loading] - Whether to show loading state
 * @param {boolean} [props.disabled] - Whether the button is interactable
 * @returns {JSX.Element} Button component
 */
export const Button = ({ title, onPress, variant = 'primary', loading = false, disabled = false }) => {
  const { colors } = useTheme();

  const buttonStyle = [
    styles.button,
    variant === 'primary' && { backgroundColor: THEME.PRIMARY },
    variant === 'secondary' && { backgroundColor: colors.bgSecondary, borderWidth: 1, borderColor: colors.border },
    variant === 'ghost' && { backgroundColor: 'transparent' },
    (disabled || loading) && { opacity: 0.5 },
  ];

  const textStyle = [
    styles.text,
    variant === 'primary' && { color: '#FFFFFF' },
    variant === 'secondary' && { color: colors.textPrimary },
    variant === 'ghost' && { color: THEME.PRIMARY },
  ];

  return (
    <TouchableOpacity
      style={buttonStyle}
      onPress={onPress}
      disabled={disabled || loading}
      activeOpacity={0.7}
    >
      {loading ? (
        <ActivityIndicator color={variant === 'primary' ? '#FFFFFF' : THEME.PRIMARY} size="small" />
      ) : (
        <Text style={textStyle}>{title}</Text>
      )}
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  button: {
    height: 48,
    borderRadius: SIZING.RADIUS_M,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: SPACING.XL,
    marginVertical: SPACING.S,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
  },
  text: {
    fontSize: SIZING.FONT_M,
    fontWeight: 'bold',
  },
});

export default Button;
