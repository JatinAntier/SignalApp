// ─── FILE: src/screens/ChatScreen.js ──────────────────────────────────

/**
 * Chat conversation screen: displays message history and input area.
 * Handles real-time message sending and delivery status updates.
 * @module screens/ChatScreen
 */

import React, { useEffect } from 'react';
import { FlatList, KeyboardAvoidingView, Platform, StyleSheet, View } from 'react-native';
import { useSelector } from 'react-redux';

import Header from '../components/Header';
import MessageItem from '../components/MessageItem';
import InputArea from '../components/InputArea';
import { useChat } from '../hooks/useChat';
import useTheme from '../hooks/useTheme';
import { getUuid } from '../store/auth/authSelectors';
import { SIZING } from '../constants/ui';

/**
 * Chat screen with message list and input area.
 * @param {Object} props
 * @param {Object} props.route - Navigation route prop
 * @param {Object} props.navigation - Navigation prop
 * @returns {JSX.Element} Chat screen view
 */
export const ChatScreen = ({ route, navigation }) => {
  const { title, conversationId } = route.params;
  const { messages, sendMessage, loadConversationHistory, setActiveConversation } = useChat(conversationId);
  const { colors } = useTheme();
  const ownUuid = useSelector(getUuid);
  console.log("messages>>>>>>>>>>>>>", messages);
  useEffect(() => {
    setActiveConversation(conversationId);
    loadConversationHistory(conversationId);
  }, [conversationId, loadConversationHistory, setActiveConversation]);

  const handleSend = (text) => {
    sendMessage(text, conversationId);
  };

  const headerActions = [
    { icon: 'video', onPress: () => console.log('Video Call') },
    { icon: 'phone', onPress: () => console.log('Voice Call') },
    { icon: 'dots-vertical', onPress: () => navigation.navigate('SafetyNumber', { contactUUID: conversationId }) },
  ];

  return (
    <View style={[styles.container, { backgroundColor: colors.bgPrimary }]}>
      <Header title={title} onBack={() => navigation.goBack()} actions={headerActions} />
      <FlatList
        data={messages}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => <MessageItem message={item} ownUuid={ownUuid} />}
        contentContainerStyle={styles.listContent}
        inverted
      />
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 90 : 0}
      >
        <InputArea onSend={handleSend} />
      </KeyboardAvoidingView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  listContent: {
    paddingVertical: SIZING.PADDING_L || 20,
  },
});

export default ChatScreen;
