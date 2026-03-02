// ─── FILE: src/components/SettingItem.js ──────────────────────────────────

/**
 * Settings list item component with icon, title, and optional value/toggle.
 * @module components/SettingItem
 */

import React from 'react';
import { StyleSheet, Switch, Text, TouchableOpacity, View } from 'react-native';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';

import { SPACING, SIZING, THEME } from '../constants/ui';
import useTheme from '../hooks/useTheme';

/**
 * Settings item with customizable icons and interactive controls (switch/press).
 * @param {Object} props
 * @param {string} props.icon - Material icon name
 * @param {string} props.title - Settings item label
 * @param {string} [props.value] - Current value text
 * @param {boolean} [props.isSwitch] - Whether the item has a toggle
 * @param {boolean} [props.switchValue] - Toggle value
 * @param {Function} [props.onValueChange] - Toggle change callback
 * @param {Function} [props.onPress] - Press callback
 * @returns {JSX.Element} Setting row
 */
export const SettingItem = ({ icon, title, value, isSwitch, switchValue, onValueChange, onPress }) => {
  const { colors } = useTheme();

  return (
    <TouchableOpacity onPress={onPress} disabled={isSwitch} style={[styles.container, { borderBottomColor: colors.border }]}>
      <View style={styles.left}>
        <Icon name={icon} size={24} color={colors.textSecondary} style={styles.icon} />
        <Text style={[styles.title, { color: colors.textPrimary }]}>{title}</Text>
      </View>
      <View style={styles.right}>
        {value && <Text style={[styles.value, { color: colors.textSecondary }]}>{value}</Text>}
        {isSwitch ? (
          <Switch value={switchValue} onValueChange={onValueChange} thumbColor={THEME.PRIMARY} trackColor={{ true: THEME.PRIMARY_LIGHT, false: colors.border }} />
        ) : (
          <Icon name="chevron-right" size={24} color={colors.textSecondary} />
        )}
      </View>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: SPACING.L,
    paddingHorizontal: SPACING.XL,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  left: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  icon: {
    marginRight: SPACING.XL,
  },
  title: {
    fontSize: SIZING.FONT_M,
    fontWeight: '500',
  },
  right: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  value: {
    marginRight: SPACING.M,
    fontSize: SIZING.FONT_S,
  },
});

export default SettingItem;
