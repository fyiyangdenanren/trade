import React, { useMemo } from 'react';
import { Text, StyleSheet, TextStyle } from 'react-native';
import Big from 'big.js';
import { colors } from '@/theme/colors';

interface PriceTextProps {
  price: string;
  comparePrice?: string;
  fontSize?: number;
  decimals?: number;
  showSign?: boolean;
  style?: TextStyle;
}

const PriceText: React.FC<PriceTextProps> = ({
  price,
  comparePrice,
  fontSize = 14,
  decimals = 2,
  showSign = false,
  style,
}) => {
  const { displayText, color } = useMemo(() => {
    let formattedPrice = price;
    try {
      const num = new Big(price);
      if (num.eq(0)) {
        formattedPrice = `0.${'0'.repeat(decimals)}`;
      } else if (num.lt(0.01)) {
        formattedPrice = num.toFixed(6);
      } else if (num.lt(1)) {
        formattedPrice = num.toFixed(4);
      } else {
        formattedPrice = num.toFixed(decimals);
      }
    } catch {
      formattedPrice = price;
    }

    let colorValue = colors.textPrimary;
    let prefix = '';

    if (comparePrice !== undefined) {
      try {
        const diff = new Big(price).minus(new Big(comparePrice));
        if (diff.gt(0)) {
          colorValue = colors.green;
          prefix = showSign ? '+' : '';
        } else if (diff.lt(0)) {
          colorValue = colors.red;
        }
      } catch {
        // Use default color
      }
    }

    return {
      displayText: `${prefix}${formattedPrice}`,
      color: colorValue,
    };
  }, [price, comparePrice, decimals, showSign]);

  return (
    <Text style={[{ color, fontSize, fontFamily: 'monospace', fontWeight: '600' }, style]}>
      {displayText}
    </Text>
  );
};

export default PriceText;