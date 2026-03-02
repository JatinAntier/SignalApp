// ─── FILE: src/components/ConversationItem.js ──────────────────────────────────

/**
 * Chat list item component representing a single conversation with summary info.
 * Displays contact name, last message snippet, timestamp, and unread count.
 * @module components/ConversationItem
 */

import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';

import { SPACING, SIZING, THEME } from '../constants/ui';
import useTheme from '../hooks/useTheme';
import Avatar from './Avatar';

/**
 * Conversation item with name, last message, and unread indicator.
 * @param {Object} props
 * @param {Object} props.conversation - Conversation data { id, name, lastMessage, timestamp, unreadCount }
 * @param {Function} props.onPress - Select conversation callback
 * @returns {JSX.Element} Chat list item
 */
export const ConversationItem = ({ conversation, onPress }) => {
  const { colors } = useTheme();

  return (
    <TouchableOpacity onPress={onPress} style={[styles.container, { borderBottomColor: colors.border }]}>
      <Avatar size={50} name={conversation.name} url={conversation.avatar} />
      <View style={styles.content}>
        <View style={styles.topRow}>
          <Text style={[styles.name, { color: colors.textPrimary }]} numberOfLines={1}>
            {conversation.name}
          </Text>
          <Text style={[styles.time, { color: colors.textSecondary }]}>
            {conversation.timestamp ? new Date(conversation.timestamp).toLocaleDateString() : ''}
          </Text>
        </View>
        <View style={styles.bottomRow}>
          <Text style={[styles.snippet, { color: colors.textSecondary }]} numberOfLines={1}>
            {conversation.lastMessage}
          </Text>
          {conversation.unreadCount > 0 && (
            <View style={styles.unreadBadge}>
              <Text style={styles.unreadText}>{conversation.unreadCount}</Text>
            </View>
          )}
        </View>
      </View>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: SPACING.M,
    paddingHorizontal: SPACING.L,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  content: {
    flex: 1,
    marginLeft: SPACING.M,
    justifyContent: 'center',
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: SPACING.XS,
  },
  name: {
    fontSize: SIZING.FONT_M,
    fontWeight: '600',
    flex: 1,
  },
  time: {
    fontSize: SIZING.FONT_XS,
    marginLeft: SPACING.M,
  },
  bottomRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  snippet: {
    fontSize: SIZING.FONT_S,
    flex: 1,
  },
  unreadBadge: {
    backgroundColor: THEME.PRIMARY,
    borderRadius: 10,
    minWidth: 20,
    height: 20,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: SPACING.S,
  },
  unreadText: {
    color: '#FFFFFF',
    fontSize: SIZING.FONT_XXS,
    fontWeight: 'bold',
  },
});

export default ConversationItem;
