// ─── FILE: src/components/PermissionRow.js ──────────────────────────────────

/**
 * Individual permission row component displaying permission name,
 * description, status, and an action button.
 * @module components/PermissionRow
 */

import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';

import { SPACING, RADIUS, FONT_SIZES, COLORS } from '../constants/ui';

/**
 * Renders a single permission item with status indicator and action button.
 * @param {Object} props
 * @param {string} props.title - Permission display name
 * @param {string} props.desc - Permission description
 * @param {string} props.icon - MaterialCommunityIcon name
 * @param {string} props.status - 'undetermined' | 'granted' | 'blocked'
 * @param {Function} props.onPress - Handler for Allow/Settings button press
 * @returns {JSX.Element}
 */
export const PermissionRow = ({ title, desc, icon, status, onPress }) => {
    const isGranted = status === 'granted';
    const isBlocked = status === 'blocked';

    const getStatusIcon = () => {
        if (isGranted) return 'check-circle';
        if (isBlocked) return 'alert-circle';
        return 'circle-outline';
    };

    const getStatusColor = () => {
        if (isGranted) return '#4CAF50';
        if (isBlocked) return '#FF9800';
        return '#8A8A8A';
    };

    const getButtonLabel = () => {
        if (isGranted) return 'Allowed';
        if (isBlocked) return 'Settings';
        return 'Allow';
    };

    return (
        <View style={styles.container}>
            {/* Left icon */}
            <View style={[styles.iconContainer, isGranted && styles.iconGranted]}>
                <Icon
                    name={icon || 'shield-check'}
                    size={22}
                    color={isGranted ? '#4CAF50' : '#3A76F0'}
                />
            </View>

            {/* Text content */}
            <View style={styles.textContainer}>
                <Text style={styles.title}>{title}</Text>
                <Text style={styles.desc}>{desc}</Text>
            </View>

            {/* Status + Button */}
            <View style={styles.rightContainer}>
                <Icon
                    name={getStatusIcon()}
                    size={16}
                    color={getStatusColor()}
                    style={styles.statusIcon}
                />
                <TouchableOpacity
                    onPress={onPress}
                    disabled={isGranted}
                    activeOpacity={0.7}
                    style={[
                        styles.button,
                        isGranted && styles.buttonGranted,
                        isBlocked && styles.buttonBlocked,
                    ]}
                >
                    <Text
                        style={[
                            styles.buttonText,
                            isGranted && styles.buttonTextGranted,
                            isBlocked && styles.buttonTextBlocked,
                        ]}
                    >
                        {getButtonLabel()}
                    </Text>
                </TouchableOpacity>
            </View>
        </View>
    );
};

const styles = StyleSheet.create({
    container: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: SPACING.lg,
        paddingHorizontal: SPACING.md,
        backgroundColor: '#1F1F1F',
        borderRadius: RADIUS.md,
        marginBottom: SPACING.sm,
    },
    iconContainer: {
        width: 44,
        height: 44,
        borderRadius: 22,
        backgroundColor: 'rgba(58, 118, 240, 0.12)',
        alignItems: 'center',
        justifyContent: 'center',
        marginRight: SPACING.md,
    },
    iconGranted: {
        backgroundColor: 'rgba(76, 175, 80, 0.12)',
    },
    textContainer: {
        flex: 1,
        marginRight: SPACING.sm,
    },
    title: {
        fontSize: FONT_SIZES.body,
        fontWeight: '600',
        color: '#EAEAEA',
        marginBottom: 2,
    },
    desc: {
        fontSize: FONT_SIZES.sm,
        color: '#8A8A8A',
        lineHeight: 16,
    },
    rightContainer: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    statusIcon: {
        marginRight: SPACING.xs,
    },
    button: {
        paddingHorizontal: SPACING.lg,
        paddingVertical: SPACING.sm,
        backgroundColor: '#3A76F0',
        borderRadius: RADIUS.sm,
        minWidth: 80,
        alignItems: 'center',
    },
    buttonGranted: {
        backgroundColor: 'rgba(76, 175, 80, 0.15)',
    },
    buttonBlocked: {
        backgroundColor: 'rgba(255, 152, 0, 0.15)',
    },
    buttonText: {
        color: '#FFFFFF',
        fontWeight: '700',
        fontSize: FONT_SIZES.sm,
    },
    buttonTextGranted: {
        color: '#4CAF50',
    },
    buttonTextBlocked: {
        color: '#FF9800',
    },
});

export default PermissionRow;
