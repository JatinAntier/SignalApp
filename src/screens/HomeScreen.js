// ─── FILE: src/screens/HomeScreen.js ──────────────────────────────────

/**
 * Main home screen: displays conversation list and navigation to chats.
 * Handles contact discovery and new conversation triggers.
 * @module screens/HomeScreen
 */

import React, { useEffect } from 'react';
import { FlatList, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useDispatch, useSelector } from 'react-redux';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';

import Header from '../components/Header';
import ConversationItem from '../components/ConversationItem';
import { useChat } from '../hooks/useChat';
import useTheme from '../hooks/useTheme';
import { SPACING, SIZING, THEME } from '../constants/ui';

/**
 * Home screen with list of conversations.
 * @param {Object} props
 * @param {Object} props.navigation - Navigation prop
 * @returns {JSX.Element} Home screen view
 */
export const HomeScreen = ({ navigation }) => {
  const { conversations, activeConversationId, setActiveConversation } = useChat();
  const { colors } = useTheme();

  const handleSelectConversation = (conv) => {
    setActiveConversation(conv.id);
    navigation.navigate('Chat', { title: conv.name, conversationId: conv.id });
  };

  const headerActions = [
    { icon: 'magnify', onPress: () => console.log('Search') },
    { icon: 'dots-vertical', onPress: () => navigation.navigate('Settings') },
  ];

  return (
    <View style={[styles.container, { backgroundColor: colors.bgPrimary }]}>
      <Header title="Signal" actions={headerActions} />
      <FlatList
        data={conversations}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <ConversationItem
            conversation={item}
            onPress={() => handleSelectConversation(item)}
          />
        )}
        ListEmptyComponent={
          <View style={styles.empty}>
            <Icon name="message-outline" size={60} color={colors.textSecondary} />
            <Text style={[styles.emptyText, { color: colors.textSecondary }]}>
              No conversations yet. Start messaging!
            </Text>
          </View>
        }
      />
      {/* <TouchableOpacity
        style={[styles.fab, { backgroundColor: THEME.PRIMARY }]}
        onPress={() => navigation.navigate('GroupCreate')}
      >
        <Icon name="pencil" size={24} color="#FFFFFF" />
      </TouchableOpacity> */}
      <TouchableOpacity
        style={[styles.fab, { backgroundColor: THEME.PRIMARY }]}
        onPress={() => navigation.navigate('NewChat')}
      >
        <Icon name="message-plus" size={24} color="#FFFFFF" />
      </TouchableOpacity>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  empty: {
    flex: 1,
    paddingTop: 100,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: SPACING.XL,
  },
  emptyText: {
    fontSize: SIZING.FONT_M,
    marginTop: SPACING.L,
    textAlign: 'center',
  },
  fab: {
    position: 'absolute',
    right: SPACING.XL,
    bottom: SPACING.XL,
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 6,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.3,
    shadowRadius: 4.65,
  },
});

export default HomeScreen;
