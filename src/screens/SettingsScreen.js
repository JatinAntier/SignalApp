// ─── FILE: src/screens/SettingsScreen.js ──────────────────────────────────

/**
 * Settings screen: handles user preferences like theme, notifications, and privacy.
 * Manages identity management and account unregistering.
 * @module screens/SettingsScreen
 */

import React from 'react';
import { StyleSheet, Text, View, ScrollView, TouchableOpacity } from 'react-native';
import { useDispatch, useSelector } from 'react-redux';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';

import { UI, SPACING, SIZING, THEME } from '../constants/ui';
import useTheme from '../hooks/useTheme';
import { useAuth } from '../hooks/useAuth';
import Header from '../components/Header';
import SettingItem from '../components/SettingItem';
import Button from '../components/Button';
import Avatar from '../components/Avatar';
import { getOwnProfile } from '../store/profile/profileSelectors';
import { logout } from '../store/auth/authSlice';

/**
 * Settings screen with list of preference rows.
 * @param {Object} props
 * @param {Object} props.navigation - Navigation prop
 * @returns {JSX.Element} Settings screen view
 */
export const SettingsScreen = ({ navigation }) => {
  const { colors, isDarkMode, toggleTheme } = useTheme();
  const { phoneNumber } = useAuth();
  const ownProfile = useSelector(getOwnProfile);
  const dispatch = useDispatch();

  const handleDeleteAccount = () => {
    dispatch({ type: 'transfer/UNREGISTER' });
    navigation.replace('Login');
  };

  const handleLogoutPress = () => {
    dispatch(logout());
    navigation.replace('Login');
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.bgPrimary }]}>
      <Header title="Settings" onBack={() => navigation.goBack()} />
      <ScrollView>
        <TouchableOpacity
          style={[styles.profileRow, { borderBottomColor: colors.border }]}
          onPress={() => navigation.navigate('Profile')}
        >
          <Avatar size={60} name={ownProfile.name} url={ownProfile.avatarUrl} />
          <View style={styles.profileText}>
            <Text style={[styles.profileName, { color: colors.textPrimary }]}>{ownProfile.name || 'Setup Profile'}</Text>
            <Text style={[styles.profilePhone, { color: colors.textSecondary }]}>{phoneNumber}</Text>
          </View>
        </TouchableOpacity>

        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: THEME.PRIMARY }]}>Appearance</Text>
          <SettingItem
            icon="theme-light-dark"
            title="Dark Mode"
            isSwitch
            switchValue={isDarkMode}
            onValueChange={toggleTheme}
          />
        </View>

        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: THEME.PRIMARY }]}>Privacy</Text>
          <SettingItem
            icon="shield-check-outline"
            title="Screen Lock"
            isSwitch
            switchValue={false}
            onValueChange={() => console.log('Toggle screen lock')}
          />
          <SettingItem
            icon="eye-off-outline"
            title="Read Receipts"
            isSwitch
            switchValue={true}
            onValueChange={() => console.log('Toggle read receipts')}
          />
          <SettingItem
            icon="identifier"
            title="Safety Numbers"
            onPress={() => console.log('Show all safety numbers')}
          />
        </View>

        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: THEME.PRIMARY }]}>Account</Text>
          <SettingItem
            icon="cellphone"
            title="Change Phone Number"
            onPress={() => console.log('Change phone number')}
          />
          <SettingItem
            icon="logout"
            title="Logout"
            onPress={handleLogoutPress}
          />
          <SettingItem
            icon="delete-outline"
            title="Delete Account"
            onPress={handleDeleteAccount}
          />
        </View>
        <View style={styles.footer}>
          <Text style={[styles.version, { color: colors.textSecondary }]}>Signal Demo v1.0.0</Text>
        </View>
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  profileRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: SPACING.XL,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  profileText: {
    marginLeft: SPACING.L,
  },
  profileName: {
    fontSize: SIZING.FONT_L,
    fontWeight: 'bold',
  },
  profilePhone: {
    fontSize: SIZING.FONT_S,
    marginTop: SPACING.XS,
  },
  section: {
    marginTop: SPACING.XXL,
  },
  sectionTitle: {
    fontSize: SIZING.FONT_S,
    fontWeight: 'bold',
    marginLeft: SPACING.XL,
    marginBottom: SPACING.M,
    textTransform: 'uppercase',
  },
  footer: {
    padding: SPACING.XXL,
    alignItems: 'center',
  },
  version: {
    fontSize: SIZING.FONT_XS,
  },
});

export default SettingsScreen;
