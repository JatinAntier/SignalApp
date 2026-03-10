// ─── FILE: src/components/InputArea.js ──────────────────────────────────

/**
 * Message input component with multiline support, attachment, and send icons.
 * Handles typing indicators and theme-aware input styling.
 * @module components/InputArea
 */

import React, { useState } from 'react';
import { StyleSheet, TextInput, TouchableOpacity, View } from 'react-native';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';

import { SPACING, SIZING, THEME } from '../constants/ui';
import { CRYPTO } from '../constants/crypto';
import useTheme from '../hooks/useTheme';

/**
 * Message input field with attachment and send controls.
 * @param {Object} props
 * @param {Function} props.onSend - Send message callback
 * @param {Function} [props.onAttach] - Attachment library open callback
 * @param {Function} [props.onTyping] - Typing indicator callback
 * @returns {JSX.Element} Input area
 */
export const InputArea = ({ onSend, onAttach, onTyping }) => {
  const { colors } = useTheme();
  const [text, setText] = useState('');

  const handleSend = () => {
    if (text.trim()) {
      onSend(text.trim());
      setText('');
    }
  };

  const handleChange = (val) => {
    setText(val);
    if (onTyping) onTyping(val.length > 0);
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.bgPrimary, borderTopColor: colors.border }]}>
      <TouchableOpacity onPress={onAttach} style={styles.iconButton}>
        <Icon name="plus" size={24} color={colors.textSecondary} />
      </TouchableOpacity>
      <View style={[styles.inputContainer, { backgroundColor: colors.bgSecondary, borderColor: colors.border }]}>
        <TextInput
          style={[styles.input, { color: colors.textPrimary }]}
          placeholder="New message"
          placeholderTextColor={colors.textSecondary}
          multiline
          maxLength={CRYPTO.MESSAGE_MAX_BYTES || 2000}
          value={text}
          onChangeText={handleChange}
        />
        <TouchableOpacity style={styles.iconButton}>
          <Icon name="sticker-emoji" size={24} color={colors.textSecondary} />
        </TouchableOpacity>
      </View>
      <TouchableOpacity
        onPress={handleSend}
        disabled={!text.trim()}
        style={[styles.sendButton, { backgroundColor: text.trim() ? THEME.PRIMARY : colors.bgSecondary }]}
      >
        <Icon name="send" size={24} color={text.trim() ? '#FFFFFF' : colors.textSecondary} />
      </TouchableOpacity>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    padding: SPACING.S,
    flexDirection: 'row',
    alignItems: 'center',
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  iconButton: {
    padding: SPACING.S,
    marginHorizontal: SPACING.XS,
  },
  inputContainer: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: SIZING.RADIUS_XL,
    borderWidth: 1,
    paddingHorizontal: SPACING.M,
    marginHorizontal: SPACING.S,
    maxHeight: 120,
  },
  input: {
    flex: 1,
    fontSize: SIZING.FONT_M,
    paddingVertical: SPACING.S,
    minHeight: 40,
  },
  sendButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: SPACING.XS,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 2,
  },
});

export default InputArea;
