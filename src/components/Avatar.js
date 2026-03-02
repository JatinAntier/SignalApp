// ─── FILE: src/components/Avatar.js ──────────────────────────────────

/**
 * Avatar component for displaying contact profile images or name initials.
 * Handles fallback to initials with theme-aware background colors.
 * @module components/Avatar
 */

import React from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';

import { UI, SIZING, THEME } from '../constants/ui';
import useTheme from '../hooks/useTheme';

/**
 * Circular avatar component with initials or image support.
 * @param {Object} props
 * @param {number} props.size - Avatar diameter in pixels
 * @param {string} props.name - Profile name for initials fallback
 * @param {string} [props.url] - Image URI or base64 data
 * @returns {JSX.Element} Avatar view
 */
export const Avatar = ({ size, name, url }) => {
  const { colors } = useTheme();

  const initials = name
    ? name.split(' ').map((n) => n[0]).join('').substring(0, 2).toUpperCase()
    : '?';

  const avatarStyle = {
    width: size,
    height: size,
    borderRadius: size / 2,
    backgroundColor: THEME.PRIMARY,
    alignItems: 'center',
    justifyContent: 'center',
  };

  return (
    <View style={[styles.container, avatarStyle]}>
      {url ? (
        <Image source={{ uri: url }} style={[styles.image, { borderRadius: size / 2 }]} />
      ) : (
        <Text style={[styles.initials, { fontSize: size / 2.5 }]}>{initials}</Text>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    overflow: 'hidden',
  },
  image: {
    width: '100%',
    height: '100%',
  },
  initials: {
    color: '#FFFFFF',
    fontWeight: 'bold',
  },
});

export default Avatar;
