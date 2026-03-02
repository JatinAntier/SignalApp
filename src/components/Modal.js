// ─── FILE: src/components/Modal.js ──────────────────────────────────

/**
 * Standard app modal component for overlay content and action menus.
 * Handles overlay, background, and theme-aware content containers.
 * @module components/Modal
 */

import React from 'react';
import { Modal as RNModal, StyleSheet, Text, TouchableOpacity, View } from 'react-native';

import { SPACING, SIZING, THEME } from '../constants/ui';
import useTheme from '../hooks/useTheme';

/**
 * Custom modal with customizable header and actions.
 * @param {Object} props
 * @param {boolean} props.visible - Whether the modal is shown
 * @param {Function} props.onClose - Modal dismissal callback
 * @param {string} props.title - Modal title
 * @param {JSX.Element} props.children - Modal content
 * @param {Array<Object>} [props.actions] - Action button objects { title, onPress }
 * @returns {JSX.Element} Modal view
 */
export const Modal = ({ visible, onClose, title, children, actions = [] }) => {
  const { colors } = useTheme();

  return (
    <RNModal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <TouchableOpacity style={styles.overlay} activeOpacity={1} onPress={onClose}>
        <View style={[styles.modal, { backgroundColor: colors.bgPrimary, borderColor: colors.border }]}>
          <View style={[styles.header, { borderBottomColor: colors.border }]}>
            <Text style={[styles.title, { color: colors.textPrimary }]}>{title}</Text>
          </View>
          <View style={styles.body}>{children}</View>
          <View style={styles.footer}>
            {actions.map((action, index) => (
              <TouchableOpacity key={index} onPress={action.onPress} style={styles.actionButton}>
                <Text style={[styles.actionText, { color: THEME.PRIMARY }]}>{action.title}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>
      </TouchableOpacity>
    </RNModal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: SPACING.XL,
  },
  modal: {
    width: '100%',
    borderRadius: SIZING.RADIUS_L,
    borderWidth: 1,
    overflow: 'hidden',
    elevation: 5,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 10,
  },
  header: {
    padding: SPACING.L,
    borderBottomWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
  },
  title: {
    fontSize: SIZING.FONT_L,
    fontWeight: 'bold',
  },
  body: {
    padding: SPACING.L,
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    paddingHorizontal: SPACING.L,
    paddingBottom: SPACING.L,
  },
  actionButton: {
    marginLeft: SPACING.XL,
    paddingVertical: SPACING.S,
  },
  actionText: {
    fontSize: SIZING.FONT_M,
    fontWeight: 'bold',
  },
});

export default Modal;
