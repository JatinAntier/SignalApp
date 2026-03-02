// ─── FILE: src/screens/GroupCreateScreen.js ──────────────────────────────────

/**
 * Group creation screen: handles group name and member selection.
 * Triggers group sender key generation and E2EE distribution.
 * @module screens/GroupCreateScreen
 */

import React, { useState } from 'react';
import { StyleSheet, Text, View, FlatList, TouchableOpacity } from 'react-native';
import { useDispatch, useSelector } from 'react-redux';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';

import { UI, SPACING, SIZING, THEME } from '../constants/ui';
import useTheme from '../hooks/useTheme';
import { createGroup } from '../store/group/groupSlice';
import Header from '../components/Header';
import Input from '../components/Input';
import Avatar from '../components/Avatar';
import Button from '../components/Button';

/**
 * Screen for creating a new messenger group.
 * @param {Object} props
 * @param {Object} props.navigation - Navigation prop
 * @returns {JSX.Element} Group creation view
 */
export const GroupCreateScreen = ({ navigation }) => {
  const { colors } = useTheme();
  const dispatch = useDispatch();
  const [name, setName] = useState('');
  const [selectedMembers, setSelectedMembers] = useState([]);

  // Mock member list for demo
  const members = [
    { id: 'uuid-1', name: 'Alice', phone: '+1 555-001' },
    { id: 'uuid-2', name: 'Bob', phone: '+1 555-002' },
    { id: 'uuid-3', name: 'Charlie', phone: '+1 555-003' },
  ];

  const toggleMember = (id) => {
    setSelectedMembers((prev) =>
      prev.includes(id) ? prev.filter((m) => m !== id) : [...prev, id]
    );
  };

  const handleCreate = () => {
    if (name.trim() && selectedMembers.length > 0) {
      dispatch(createGroup({ name: name.trim(), memberIds: selectedMembers }));
      navigation.replace('Home');
    }
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.bgPrimary }]}>
      <Header title="New Group" onBack={() => navigation.goBack()} />
      <View style={styles.content}>
        <Input
          label="Group Name"
          placeholder="Enter group name"
          value={name}
          onChangeText={setName}
        />
        <Text style={[styles.sectionTitle, { color: colors.textSecondary }]}>Add Members</Text>
        <FlatList
          data={members}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => (
            <TouchableOpacity
              style={[styles.memberRow, { borderBottomColor: colors.border }]}
              onPress={() => toggleMember(item.id)}
            >
              <Avatar size={40} name={item.name} />
              <View style={styles.memberText}>
                <Text style={[styles.memberName, { color: colors.textPrimary }]}>{item.name}</Text>
                <Text style={[styles.memberPhone, { color: colors.textSecondary }]}>{item.phone}</Text>
              </View>
              <Icon
                name={selectedMembers.includes(item.id) ? 'check-circle' : 'circle-outline'}
                size={24}
                color={selectedMembers.includes(item.id) ? THEME.PRIMARY : colors.textSecondary}
              />
            </TouchableOpacity>
          )}
        />
        <Button
          title="Create Group"
          onPress={handleCreate}
          disabled={!name.trim() || selectedMembers.length === 0}
        />
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    flex: 1,
    padding: SPACING.XL,
  },
  sectionTitle: {
    fontSize: SIZING.FONT_S,
    fontWeight: 'bold',
    marginTop: SPACING.XL,
    marginBottom: SPACING.L,
    textTransform: 'uppercase',
  },
  memberRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: SPACING.M,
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
  memberPhone: {
    fontSize: SIZING.FONT_XS,
  },
});

export default GroupCreateScreen;
