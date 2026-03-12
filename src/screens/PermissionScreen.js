// ─── FILE: src/screens/PermissionScreen.js ──────────────────────────────────

/**
 * Permissions screen: guides the user through granting required runtime permissions.
 * Checks and requests permissions using react-native-permissions and updates Redux.
 * @module screens/PermissionScreen
 */

import React, { useEffect, useCallback } from 'react';
import { StyleSheet, Text, View, ScrollView, SafeAreaView, Alert, Platform } from 'react-native';
import { useSelector, useDispatch } from 'react-redux';
import { check, request, RESULTS, openSettings } from 'react-native-permissions';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';

import { UI, SPACING, SIZING, THEME, COLORS, FONT_SIZES, RADIUS } from '../constants/ui';
import { updatePermission, setHasChecked, updateAllPermissions } from '../store/permissions/permissionsSlice';
import { APP_PERMISSIONS, SIGNAL_PERMISSIONS_CONFIG } from '../utils/PermissionManager';
import { PermissionRow } from '../components/PermissionRow';
import Button from '../components/Button';
import { getPermissions } from '../store/permissions/permissionsSelectors';

/**
 * Main permission requesting screen.
 * @param {Object} props
 * @param {Object} props.navigation - Navigation prop
 * @returns {JSX.Element}
 */
export const PermissionScreen = ({ navigation }) => {
    const dispatch = useDispatch();
    const permissionsState = useSelector(getPermissions);

    /**
     * Checks current permission status and updates Redux.
     */
    const checkInitialPermissions = useCallback(async () => {
        const statuses = {};
        for (const key of Object.keys(APP_PERMISSIONS)) {
            const permission = APP_PERMISSIONS[key];
            if (!permission) {
                statuses[key] = 'granted'; // Default to granted if not applicable (e.g. notifications on iOS)
                continue;
            }
            const result = await check(permission);
            statuses[key] = mapStatus(result);
        }
        dispatch(updateAllPermissions(statuses));
    }, [dispatch]);

    useEffect(() => {
        checkInitialPermissions();
    }, [checkInitialPermissions]);

    const mapStatus = (result) => {
        switch (result) {
            case RESULTS.GRANTED:
                return 'granted';
            case RESULTS.BLOCKED:
                return 'blocked';
            default:
                return 'undetermined';
        }
    };

    const handleRequest = async (key) => {
        const permission = APP_PERMISSIONS[key];
        if (!permission) return;

        const currentStatus = permissionsState[key];

        if (currentStatus === 'blocked') {
            Alert.alert(
                'Permission Blocked',
                `Please enable ${key} permission in your device settings to use this feature.`,
                [
                    { text: 'Cancel', style: 'cancel' },
                    { text: 'Open Settings', onPress: () => openSettings() },
                ]
            );
            return;
        }

        const result = await request(permission);
        dispatch(updatePermission({ name: key, status: mapStatus(result) }));
    };

    const handleContinue = () => {
        const { camera, microphone, contacts, notifications } = permissionsState;

        // Core permissions check - can be adjusted based on requirements
        if (camera === 'granted' && microphone === 'granted' && contacts === 'granted') {
            dispatch(setHasChecked());
            navigation.replace('Splash');
        } else {
            Alert.alert(
                'Permissions Required',
                'Please grant the required permissions to continue using Signal.'
            );
        }
    };

    return (
        <SafeAreaView style={[styles.container, { backgroundColor: THEME.DARK.bgPrimary }]}>
            <ScrollView contentContainerStyle={styles.scrollContent}>
                <View style={styles.header}>
                    <View style={styles.iconCircle}>
                        <Icon name="shield-lock" size={40} color={THEME.PRIMARY} />
                    </View>
                    <Text style={[styles.title, { color: THEME.DARK.textPrimary }]}>Safe & Secure</Text>
                    <Text style={[styles.subtitle, { color: THEME.DARK.textSecondary }]}>
                        Signal needs these permissions to provide a seamless encrypted messaging experience.
                    </Text>
                </View>

                <View style={styles.permissionsList}>
                    {SIGNAL_PERMISSIONS_CONFIG.map((item) => (
                        <PermissionRow
                            key={item.key}
                            title={item.title}
                            desc={item.desc}
                            icon={item.icon}
                            status={permissionsState[item.key]}
                            onPress={() => handleRequest(item.key)}
                        />
                    ))}
                </View>

                <View style={styles.footer}>
                    <Text style={styles.privacyNote}>
                        Your profile and messages are always end-to-end encrypted. Signal can never read or access your data.
                    </Text>
                    <Button
                        title="Continue"
                        onPress={handleContinue}
                        style={styles.continueButton}
                    />
                </View>
            </ScrollView>
        </SafeAreaView>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
    },
    scrollContent: {
        padding: SPACING.XL,
        flexGrow: 1,
    },
    header: {
        alignItems: 'center',
        marginTop: SPACING.XXL,
        marginBottom: SPACING.XXL,
    },
    iconCircle: {
        width: 80,
        height: 80,
        borderRadius: 40,
        backgroundColor: 'rgba(58, 118, 240, 0.1)',
        alignItems: 'center',
        justifyContent: 'center',
        marginBottom: SPACING.L,
    },
    title: {
        fontSize: FONT_SIZES.title,
        fontWeight: 'bold',
        textAlign: 'center',
    },
    subtitle: {
        fontSize: FONT_SIZES.body,
        textAlign: 'center',
        marginTop: SPACING.M,
        paddingHorizontal: SPACING.M,
        lineHeight: 22,
    },
    permissionsList: {
        flex: 1,
    },
    footer: {
        marginTop: SPACING.huge,
        paddingBottom: SPACING.L,
    },
    privacyNote: {
        fontSize: FONT_SIZES.xs,
        color: '#8A8A8A',
        textAlign: 'center',
        marginBottom: SPACING.L,
        lineHeight: 18,
    },
    continueButton: {
        width: '100%',
    },
});

export default PermissionScreen;
