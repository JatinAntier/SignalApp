// ─── FILE: src/screens/ProfileScreen.js ──────────────────────────────────

/**
 * Account profile screen: handles user name, about text, and avatar image updates.
 * Manages encrypted profile field updates.
 * @module screens/ProfileScreen
 */

import React, { useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View, ScrollView } from 'react-native';
import { useSelector } from 'react-redux';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';

import { UI, SPACING, SIZING, THEME } from '../constants/ui';
import useTheme from '../hooks/useTheme';
import { useProfile } from '../hooks/useProfile';
import Header from '../components/Header';
import Avatar from '../components/Avatar';
import Input from '../components/Input';
import Button from '../components/Button';

/**
 * Profile screen for user name and about updates.
 * @param {Object} props
 * @param {Object} props.navigation - Navigation prop
 * @returns {JSX.Element} Profile screen view
 */
export const ProfileScreen = ({ navigation }) => {
  const { colors } = useTheme();
  const { ownProfile, isLoading, updateOwnProfile } = useProfile();
  const [name, setName] = useState(ownProfile.name || '');
  const [about, setAbout] = useState(ownProfile.about || '');

  const handleSave = () => {
    updateOwnProfile(name, about, ownProfile.emoji || '👋');
    navigation.goBack();
  };

  const headerActions = [
    { icon: 'check', onPress: handleSave },
  ];

  return (
    <View style={[styles.container, { backgroundColor: colors.bgPrimary }]}>
      <Header title="Profile" onBack={() => navigation.goBack()} actions={headerActions} />
      <ScrollView contentContainerStyle={styles.content}>
        <TouchableOpacity style={styles.avatarContainer} onPress={() => console.log('Pick Avatar')}>
          <Avatar size={100} name={name} url={ownProfile.avatarUrl} />
          <View style={[styles.avatarEdit, { backgroundColor: THEME.PRIMARY }]}>
            <Icon name="camera" size={18} color="#FFFFFF" />
          </View>
        </TouchableOpacity>
        <View style={styles.form}>
          <Input
            label="Name"
            placeholder="Your name"
            value={name}
            onChangeText={setName}
          />
          <Input
            label="About"
            placeholder="Introduce yourself"
            value={about}
            onChangeText={setAbout}
          />
          <Text style={[styles.help, { color: colors.textSecondary }]}>
            Your profile is end-to-end encrypted. Only your contacts will see your name and photo.
          </Text>
        </View>
        <Button
          title="Save Changes"
          onPress={handleSave}
          loading={isLoading}
          disabled={!name.trim()}
        />
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    padding: SPACING.XL,
    alignItems: 'center',
  },
  avatarContainer: {
    marginBottom: SPACING.XXL,
    position: 'relative',
  },
  avatarEdit: {
    position: 'absolute',
    right: 0,
    bottom: 0,
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: '#FFFFFF',
  },
  form: {
    width: '100%',
    marginBottom: SPACING.XXL,
  },
  help: {
    fontSize: SIZING.FONT_XS,
    marginTop: SPACING.L,
    textAlign: 'center',
    lineHeight: 18,
  },
});

export default ProfileScreen;
