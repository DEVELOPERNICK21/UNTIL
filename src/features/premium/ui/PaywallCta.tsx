/**
 * The subscribe button and the renewal terms under it. When the store offers this person a free
 * trial on the chosen plan, the button says so and the terms state the trial first; otherwise it
 * is the plain "Subscribe · renews yearly" it has always been.
 */

import React from 'react';
import { StyleSheet, TouchableOpacity } from 'react-native';
import { Text } from '../../../shared/ui';
import {
  Radius,
  Spacing,
  Weight,
  getFontFamilyForWeight,
  useTheme,
} from '../../../shared/theme';
import { useTranslation } from '../../../shared/i18n/useTranslation';
import {
  formatRenewalTerms,
  formatSubscribeCta,
  formatTrialCta,
  formatTrialPriceLine,
} from '../../../config/paywallCopy';
import type { PaywallPlanOption } from './PaywallPlanCards';

type Props = {
  plan: PaywallPlanOption;
  onPress: () => void;
  disabled: boolean;
};

export function PaywallCta({ plan, onPress, disabled }: Props) {
  const theme = useTheme();
  const { t } = useTranslation();
  const priceWithPeriod = `${plan.price}${plan.periodLabel ?? ''}`;
  const label = plan.trialDays
    ? formatTrialCta(plan.trialDays)
    : formatSubscribeCta(plan.renewalInterval);
  const subLine = plan.trialDays
    ? formatTrialPriceLine(priceWithPeriod)
    : t('premium.cta.priceLine', { price: priceWithPeriod });
  const terms = formatRenewalTerms(
    plan.price,
    plan.renewalInterval,
    plan.trialDays,
  );

  return (
    <>
      <TouchableOpacity
        style={[styles.continueBtn, { backgroundColor: theme.percent }]}
        onPress={onPress}
        disabled={disabled}
        activeOpacity={0.85}
        accessibilityRole="button"
        accessibilityLabel={`${label}. ${terms}`}
      >
        <Text
          variant="body"
          style={{
            color: '#000',
            fontFamily: getFontFamilyForWeight(Weight.semibold),
          }}
        >
          {label}
        </Text>
        <Text variant="micro" style={styles.continueSub}>
          {subLine}
        </Text>
      </TouchableOpacity>

      <Text
        variant="caption"
        style={[styles.renewalTerms, { color: theme.textSecondary }]}
      >
        {terms}
      </Text>
    </>
  );
}

const styles = StyleSheet.create({
  continueBtn: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: Spacing[3],
    paddingHorizontal: Spacing[4],
    borderRadius: Radius.full,
    marginBottom: Spacing[2],
  },
  continueSub: {
    color: 'rgba(0,0,0,0.65)',
    marginTop: 2,
    fontSize: 11,
    lineHeight: 14,
  },
  renewalTerms: {
    textAlign: 'center',
    lineHeight: 18,
    marginBottom: Spacing[2],
    paddingHorizontal: Spacing[2],
  },
});
