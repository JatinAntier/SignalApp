// ─── FILE: src/screens/GroupDetailScreen.js ──────────────────────────────────

/**
 * Group detail screen: displays group info, members, and allows group management.
 * Handles member removal and group deletion.
 * @module screens/GroupDetailScreen
 */

import React from 'react';
import { StyleSheet, Text, View, FlatList, TouchableOpacity } from 'react-native';
import { useDispatch, useSelector } from 'react-redux';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';

import { UI, SPACING, SIZING, THEME } from '../constants/ui';
import useTheme from '../hooks/useTheme';
import Header from '../components/Header';
import Avatar from '../components/Avatar';
import SettingItem from '../components/SettingItem';

/**
 * Screen for viewing and managing messenger group details.
 * @param {Object} props
 * @param {Object} props.route - Navigation route prop
 * @param {Object} props.navigation - Navigation prop
 * @returns {JSX.Element} Group detail view
 */
export const GroupDetailScreen = ({ route, navigation }) => {
  const { groupId } = route.params;
  const { colors } = useTheme();
  const group = useSelector((state) => state.group.groups[groupId]);

  const handleRemoveMember = (userId) => {
    // Dispatch action to remove member and rotate keys
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.bgPrimary }]}>
      <Header title="Group Details" onBack={() => navigation.goBack()} />
      <View style={styles.header}>
        <Avatar size={100} name={group?.name} url={group?.avatar} />
        <Text style={[styles.name, { color: colors.textPrimary }]}>{group?.name}</Text>
        <Text style={[styles.info, { color: colors.textSecondary }]}>{group?.members?.length} members</Text>
      </View>
      <View style={styles.section}>
        <Text style={[styles.sectionTitle, { color: THEME.PRIMARY }]}>Members</Text>
        <FlatList
          data={group?.members || []}
          keyExtractor={(item) => item}
          renderItem={({ item }) => (
            <View style={[styles.memberRow, { borderBottomColor: colors.border }]}>
              <Avatar size={40} name={item} />
              <View style={styles.memberText}>
                <Text style={[styles.memberName, { color: colors.textPrimary }]}>{item}</Text>
              </View>
              <Icon name="account-minus-outline" size={24} color={THEME.DANGER} onPress={() => handleRemoveMember(item)} />
            </View>
          )}
        />
      </View>
      <View style={styles.footer}>
        <TouchableOpacity style={styles.dangerButton}>
          <Icon name="logout-variant" size={24} color={THEME.DANGER} />
          <Text style={styles.dangerText}>Leave Group</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    alignItems: 'center',
    padding: SPACING.XXL,
  },
  name: {
    fontSize: SIZING.FONT_XL,
    fontWeight: 'bold',
    marginTop: SPACING.L,
  },
  info: {
    fontSize: SIZING.FONT_S,
    marginTop: SPACING.XS,
  },
  section: {
    flex: 1,
    marginTop: SPACING.XL,
  },
  sectionTitle: {
    fontSize: SIZING.FONT_S,
    fontWeight: 'bold',
    marginLeft: SPACING.XL,
    marginBottom: SPACING.L,
    textTransform: 'uppercase',
  },
  memberRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: SPACING.M,
    paddingHorizontal: SPACING.XL,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  memberText: {
    flex: 1,
    marginLeft: SPACING.M,
  },
  memberName: {
    fontSize: SIZING.FONT_M,
    fontWeight: '500',
  },
  footer: {
    padding: SPACING.XXL,
  },
  dangerButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  dangerText: {
    color: THEME.DANGER,
    fontSize: SIZING.FONT_M,
    fontWeight: 'bold',
    marginLeft: SPACING.M,
  },
});

export default GroupDetailScreen;
