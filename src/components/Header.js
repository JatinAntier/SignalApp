// ─── FILE: src/components/Header.js ──────────────────────────────────

/**
 * Standard app header component with title, navigation, and actions.
 * @module components/Header
 */

import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';

import { UI, SPACING, SIZING } from '../constants/ui';
import useTheme from '../hooks/useTheme';

/**
 * Header component with customizable title and action buttons.
 * @param {Object} props
 * @param {string} props.title - Title text
 * @param {string} [props.subtitle] - Optional subtitle text
 * @param {Function} [props.onBack] - Back button press callback
 * @param {Array<Object>} [props.actions] - Action button objects { icon, onPress }
 * @returns {JSX.Element} Header view
 */
export const Header = ({ title, subtitle, onBack, actions = [] }) => {
  const { colors } = useTheme();

  return (
    <View style={[styles.container, { backgroundColor: colors.header, borderColor: colors.border }]}>
      <View style={styles.left}>
        {onBack && (
          <TouchableOpacity onPress={onBack} style={styles.backButton}>
            <Icon name="arrow-left" size={24} color={colors.textPrimary} />
          </TouchableOpacity>
        )}
        <View style={styles.titleContainer}>
          <Text style={[styles.title, { color: colors.textPrimary }]}>{title}</Text>
          {subtitle && (
            <Text style={[styles.subtitle, { color: colors.textSecondary }]}>{subtitle}</Text>
          )}
        </View>
      </View>
      <View style={styles.right}>
        {actions.map((action, index) => (
          <TouchableOpacity key={index} onPress={action.onPress} style={styles.actionButton}>
            <Icon name={action.icon} size={24} color={colors.textPrimary} />
          </TouchableOpacity>
        ))}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    height: UI.HEADER_HEIGHT,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: SPACING.L,
    borderBottomWidth: 1,
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
  },
  left: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  backButton: {
    marginRight: SPACING.L,
    padding: SPACING.S,
  },
  titleContainer: {
    justifyContent: 'center',
  },
  title: {
    fontSize: SIZING.FONT_L,
    fontWeight: 'bold',
  },
  subtitle: {
    fontSize: SIZING.FONT_XS,
  },
  right: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  actionButton: {
    marginLeft: SPACING.XL,
    padding: SPACING.S,
  },
});

export default Header;
