// ─── FILE: src/components/MessageItem.js ──────────────────────────────────

/**
 * Message list item component displaying individual messages with bubble logic.
 * Handles self vs. other alignment, status indicators, and theme-awareness.
 * @module components/MessageItem
 */

import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';

import { UI, SPACING, SIZING, THEME } from '../constants/ui';
import useTheme from '../hooks/useTheme';

/**
 * Message bubble component with alignment, theme, and status tracking.
 * @param {Object} props
 * @param {Object} props.message - Message data { id, senderId, body, timestamp, status }
 * @param {string} props.ownUuid - Local user UUID for alignment logic
 * @returns {JSX.Element} Message bubble
 */
export const MessageItem = ({ message, ownUuid }) => {
  const { colors, isDarkMode } = useTheme();
  const isSelf = message.senderId === ownUuid;

  const bubbleColor = isSelf
    ? THEME.PRIMARY
    : (isDarkMode ? colors.bgSecondary : colors.bgSecondary);

  const statusIcon = message.status === 'sent' ? 'check' :
                    message.status === 'delivered' ? 'check-all' :
                    message.status === 'read' ? 'check-all' :
                    message.status === 'pending' ? 'clock-outline' :
                    message.status === 'failed' ? 'alert-circle-outline' : null;

  const statusColor = message.status === 'read' ? THEME.PRIMARY : colors.textSecondary;

  return (
    <View style={[styles.container, isSelf ? styles.selfContainer : styles.otherContainer]}>
      <View style={[styles.bubble, { backgroundColor: bubbleColor }, isSelf ? styles.selfBubble : styles.otherBubble]}>
        <Text style={[styles.body, { color: isSelf ? '#FFFFFF' : colors.textPrimary }]}>
          {message.body}
        </Text>
        <View style={styles.footer}>
          <Text style={[styles.time, { color: isSelf ? 'rgba(255,255,255,0.7)' : colors.textSecondary }]}>
            {new Date(message.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
          </Text>
          {isSelf && statusIcon && (
            <Icon name={statusIcon} size={14} color={statusColor} style={styles.statusIcon} />
          )}
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    marginVertical: SPACING.XS,
    paddingHorizontal: SPACING.M,
    flexDirection: 'row',
  },
  selfContainer: {
    justifyContent: 'flex-end',
  },
  otherContainer: {
    justifyContent: 'flex-start',
  },
  bubble: {
    maxWidth: '75%',
    padding: SPACING.M,
    borderRadius: SIZING.RADIUS_L,
    elevation: 1,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 1,
  },
  selfBubble: {
    borderBottomRightRadius: 2,
  },
  otherBubble: {
    borderBottomLeftRadius: 2,
  },
  body: {
    fontSize: SIZING.FONT_M,
    lineHeight: 20,
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    marginTop: SPACING.XS,
  },
  time: {
    fontSize: SIZING.FONT_XXS,
  },
  statusIcon: {
    marginLeft: SPACING.XS,
  },
});

export default MessageItem;
