// ─── FILE: src/screens/NewChatScreen.js ──────────────────────────────────

/**
 * New Chat screen: allows the user to start a new direct 1:1 conversation
 * by entering a contact name or phone number.
 * Creates a conversation in the Redux store and navigates to ChatScreen.
 * @module screens/NewChatScreen
 */

import React, { useState } from 'react';
import {
  FlatList,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useDispatch } from 'react-redux';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';

import Header from '../components/Header';
import useTheme from '../hooks/useTheme';
import { upsertConversation } from '../store/chat/chatSlice';
import { SPACING, SIZING, THEME } from '../constants/ui';

/**
 * Generates a simple unique ID for a new conversation.
 * @returns {string} Unique conversation ID
 */
const generateId = () => 'conv-' + Date.now() + '-' + Math.random().toString(36).substr(2, 6);

/**
 * Mock contacts list for testing purposes.
 * In production this would come from the device contacts or backend API.
 */
const MOCK_CONTACTS = [
  { id: 'contact-1', name: 'Alice Johnson', phone: '+1 555 100 1001', avatar: null },
  { id: 'contact-2', name: 'Bob Smith', phone: '+1 555 200 2002', avatar: null },
  { id: 'contact-3', name: 'Charlie Davis', phone: '+1 555 300 3003', avatar: null },
  { id: 'contact-4', name: 'Diana Wilson', phone: '+1 555 400 4004', avatar: null },
  { id: 'contact-5', name: 'Eve Martinez', phone: '+1 555 500 5005', avatar: null },
  { id: 'contact-6', name: 'Frank Brown', phone: '+1 555 600 6006', avatar: null },
];

/**
 * New chat screen for starting a direct conversation.
 * @param {Object} props
 * @param {Object} props.navigation - Navigation prop
 * @returns {JSX.Element} New chat screen view
 */
export const NewChatScreen = ({ navigation }) => {
  const { colors } = useTheme();
  const dispatch = useDispatch();
  const [searchText, setSearchText] = useState('');

  // Filter mock contacts by search text
  const filteredContacts = MOCK_CONTACTS.filter((c) => {
    const query = searchText.toLowerCase();
    return c.name.toLowerCase().includes(query) || c.phone.includes(query);
  });

  /**
   * Creates a new conversation in Redux and navigates to the ChatScreen.
   * @param {Object} contact - Contact object { id, name, phone }
   */
  const handleSelectContact = (contact) => {
    const conversationId = generateId();
    const now = Date.now();

    // Create the conversation in the Redux store
    dispatch(
      upsertConversation({
        id: conversationId,
        type: 'direct',
        name: contact.name,
        phone: contact.phone,
        members: [contact.id],
        lastMessage: null,
        lastMessageTimestamp: now,
        unreadCount: 0,
      })
    );

    // Navigate to the chat screen with this new conversation
    navigation.replace('Chat', {
      title: contact.name,
      conversationId: conversationId,
    });
  };

  /**
   * Starts a conversation using a manually entered phone number.
   */
  const handleStartWithNumber = () => {
    if (!searchText.trim()) return;

    const conversationId = generateId();
    const now = Date.now();

    dispatch(
      upsertConversation({
        id: conversationId,
        type: 'direct',
        name: searchText.trim(),
        phone: searchText.trim(),
        members: [],
        lastMessage: null,
        lastMessageTimestamp: now,
        unreadCount: 0,
      })
    );

    navigation.replace('Chat', {
      title: searchText.trim(),
      conversationId: conversationId,
    });
  };

  /**
   * Renders a single contact row.
   */
  const renderContact = ({ item }) => (
    <TouchableOpacity
      style={[styles.contactRow, { borderBottomColor: colors.border }]}
      onPress={() => handleSelectContact(item)}
      activeOpacity={0.6}
    >
      <View style={[styles.avatar, { backgroundColor: THEME.PRIMARY }]}>
        <Text style={styles.avatarText}>
          {item.name.charAt(0).toUpperCase()}
        </Text>
      </View>
      <View style={styles.contactInfo}>
        <Text style={[styles.contactName, { color: colors.textPrimary }]}>
          {item.name}
        </Text>
        <Text style={[styles.contactPhone, { color: colors.textSecondary }]}>
          {item.phone}
        </Text>
      </View>
      <Icon name="message-plus-outline" size={22} color={THEME.PRIMARY} />
    </TouchableOpacity>
  );

  return (
    <View style={[styles.container, { backgroundColor: colors.bgPrimary }]}>
      <Header title="New Chat" onBack={() => navigation.goBack()} />

      {/* Search / Phone Number Input */}
      <View style={[styles.searchContainer, { backgroundColor: colors.bgSecondary }]}>
        <Icon name="magnify" size={20} color={colors.textSecondary} style={styles.searchIcon} />
        <TextInput
          style={[styles.searchInput, { color: colors.textPrimary }]}
          placeholder="Search name or enter phone number"
          placeholderTextColor={colors.textSecondary}
          value={searchText}
          onChangeText={setSearchText}
          autoFocus
        />
        {searchText.length > 0 && (
          <TouchableOpacity onPress={() => setSearchText('')}>
            <Icon name="close-circle" size={18} color={colors.textSecondary} />
          </TouchableOpacity>
        )}
      </View>

      {/* Quick action: start chat with the typed number directly */}
      {searchText.trim().length > 0 && (
        <TouchableOpacity
          style={[styles.quickAction, { borderBottomColor: colors.border }]}
          onPress={handleStartWithNumber}
          activeOpacity={0.6}
        >
          <View style={[styles.avatar, { backgroundColor: '#4CAF50' }]}>
            <Icon name="phone-plus" size={22} color="#FFFFFF" />
          </View>
          <View style={styles.contactInfo}>
            <Text style={[styles.contactName, { color: THEME.PRIMARY }]}>
              Chat with "{searchText.trim()}"
            </Text>
            <Text style={[styles.contactPhone, { color: colors.textSecondary }]}>
              Start a new conversation
            </Text>
          </View>
          <Icon name="arrow-right" size={20} color={THEME.PRIMARY} />
        </TouchableOpacity>
      )}

      {/* Contacts List */}
      <FlatList
        data={filteredContacts}
        keyExtractor={(item) => item.id}
        renderItem={renderContact}
        ListHeaderComponent={
          <Text style={[styles.sectionTitle, { color: colors.textSecondary }]}>
            Contacts
          </Text>
        }
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Icon name="account-search-outline" size={48} color={colors.textSecondary} />
            <Text style={[styles.emptyText, { color: colors.textSecondary }]}>
              No contacts found
            </Text>
          </View>
        }
        contentContainerStyle={styles.listContent}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: SPACING.L,
    marginVertical: SPACING.M,
    paddingHorizontal: SPACING.M,
    borderRadius: 12,
    height: 44,
  },
  searchIcon: {
    marginRight: SPACING.S,
  },
  searchInput: {
    flex: 1,
    fontSize: SIZING.FONT_M || 14,
    height: 44,
  },
  quickAction: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: SPACING.L,
    paddingVertical: SPACING.M,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  sectionTitle: {
    fontSize: SIZING.FONT_S || 12,
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 1,
    paddingHorizontal: SPACING.L,
    paddingTop: SPACING.L,
    paddingBottom: SPACING.S,
  },
  contactRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: SPACING.L,
    paddingVertical: SPACING.M,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: SPACING.M,
  },
  avatarText: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: 'bold',
  },
  contactInfo: {
    flex: 1,
  },
  contactName: {
    fontSize: SIZING.FONT_M || 14,
    fontWeight: '500',
  },
  contactPhone: {
    fontSize: SIZING.FONT_S || 12,
    marginTop: 2,
  },
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingTop: 60,
  },
  emptyText: {
    fontSize: SIZING.FONT_M || 14,
    marginTop: SPACING.M,
  },
  listContent: {
    paddingBottom: SPACING.XXL,
  },
});

export default NewChatScreen;
