import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { GlassCard, Text } from '../../../shared/ui';
import { Radius, Spacing, useTheme } from '../../../shared/theme';
import { useTranslation } from '../../../shared/i18n/useTranslation';
import { useHomeBanner } from '../hooks/useHomeBanner';

/** A message from the `home_banner` remote switch. Draws nothing when there is none. */
export function HomeBanner() {
  const theme = useTheme();
  const { t } = useTranslation();
  const banner = useHomeBanner();
  if (!banner) return null;

  return (
    <GlassCard style={styles.card}>
      <View style={styles.header}>
        <Text variant="sectionTitle" color="primary" numberOfLines={2} style={styles.title}>
          {banner.title}
        </Text>
        <Pressable
          onPress={banner.dismiss}
          hitSlop={12}
          accessibilityRole="button"
          accessibilityLabel={t('common.close')}
        >
          <Text variant="body" color="secondary">
            ✕
          </Text>
        </Pressable>
      </View>
      {banner.body ? (
        <Text variant="caption" color="secondary" numberOfLines={3}>
          {banner.body}
        </Text>
      ) : null}
      {banner.buttonLabel ? (
        <Pressable
          onPress={banner.open}
          accessibilityRole="button"
          accessibilityLabel={banner.buttonLabel}
          style={[styles.button, { borderColor: theme.percent }]}
        >
          <Text variant="caption" style={{ color: theme.percent }}>
            {banner.buttonLabel}
          </Text>
        </Pressable>
      ) : null}
    </GlassCard>
  );
}

const styles = StyleSheet.create({
  card: {
    marginBottom: Spacing[3],
    gap: Spacing[1],
  },
  header: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: Spacing[2],
  },
  title: {
    flex: 1,
  },
  button: {
    alignSelf: 'flex-start',
    marginTop: Spacing[1],
    borderWidth: 1,
    borderRadius: Radius.full,
    paddingHorizontal: Spacing[3],
    paddingVertical: Spacing[1],
  },
});
