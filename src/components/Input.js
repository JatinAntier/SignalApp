// ─── FILE: src/components/Input.js ──────────────────────────────────

/**
 * Standard app input component with clear icons and placeholder support.
 * Manages theme-aware input states and placeholders.
 * @module components/Input
 */

import React from 'react';
import { StyleSheet, TextInput, View, Text } from 'react-native';

import { SPACING, SIZING, THEME } from '../constants/ui';
import useTheme from '../hooks/useTheme';

/**
 * Custom text input with thematic labels and placeholder support.
 * @param {Object} props
 * @param {string} props.label - Optional field label
 * @param {string} props.placeholder - Input placeholder text
 * @param {string} props.value - Input value
 * @param {Function} props.onChangeText - Text change callback
 * @param {boolean} [props.secureTextEntry] - Whether to mask the input
 * @param {string} [props.keyboardType] - Input keyboard type
 * @returns {JSX.Element} Text input field
 */
export const Input = ({ label, placeholder, value, onChangeText, secureTextEntry = false, keyboardType = 'default' }) => {
  const { colors } = useTheme();

  return (
    <View style={styles.container}>
      {label && <Text style={[styles.label, { color: colors.textSecondary }]}>{label}</Text>}
      <View style={[styles.inputContainer, { backgroundColor: colors.bgSecondary, borderColor: colors.border }]}>
        <TextInput
          style={[styles.input, { color: colors.textPrimary }]}
          placeholder={placeholder}
          placeholderTextColor={colors.textSecondary}
          value={value}
          onChangeText={onChangeText}
          secureTextEntry={secureTextEntry}
          keyboardType={keyboardType}
          selectionColor={THEME.PRIMARY}
          autoCapitalize="none"
        />
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    marginVertical: SPACING.S,
    width: '100%',
  },
  label: {
    fontSize: SIZING.FONT_S,
    marginBottom: SPACING.S,
    fontWeight: '600',
  },
  inputContainer: {
    height: 48,
    borderRadius: SIZING.RADIUS_M,
    borderWidth: 1,
    paddingHorizontal: SPACING.M,
    justifyContent: 'center',
  },
  input: {
    fontSize: SIZING.FONT_M,
    height: '100%',
  },
});

export default Input;
