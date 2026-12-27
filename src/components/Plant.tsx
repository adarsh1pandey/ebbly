import { useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Animated, StyleSheet, View, type ViewStyle } from 'react-native';

import { useTheme } from '../theme';

/**
 * The plant that grows as tasks get done. Drawn with plain views so it needs no extra
 * native code: a seed, then a sprout, leaves, a bud, flowers and finally a little tree.
 */
export function Plant({ level, size = 120, style }: { level: number; size?: number; style?: ViewStyle }) {
  const c = useTheme();
  const [grow] = useState(() => new Animated.Value(1));
  const first = useRef(true);

  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    let cancelled = false;
    AccessibilityInfo.isReduceMotionEnabled()
      .then((reduce) => {
        if (reduce || cancelled) return;
        grow.setValue(0.82);
        Animated.spring(grow, { toValue: 1, friction: 4, tension: 80, useNativeDriver: true }).start();
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [level, grow]);

  const S = size;
  const dark = c.scheme === 'dark';
  const leaf = dark ? '#7CC08A' : '#5A9A69';
  const leafAlt = dark ? '#5FA570' : '#467F55';
  const stem = dark ? '#6FB07D' : '#4F8A5E';
  const pot = dark ? '#C98A57' : '#C0712F';
  const potRim = dark ? '#D9A06F' : '#A55F25';
  const soil = dark ? '#5A4334' : '#6B4A33';
  const bloom = dark ? '#F2A58F' : '#E07A66';
  const bloomCenter = dark ? '#F6D38B' : '#E9B44C';
  const trunk = dark ? '#A47B5A' : '#7D5A3C';

  const potW = S * 0.44;
  const potH = S * 0.2;
  const ground = potH;
  const isTree = level >= 11;
  const stemHeights = [0, 0, 0.14, 0.22, 0.3, 0.36, 0.42, 0.46, 0.5, 0.54, 0.56];
  const stemH = isTree ? S * 0.3 : S * (stemHeights[Math.min(level, 10)] ?? 0);
  const leaves = isTree ? 0 : Math.max(0, Math.min(level - 1, 6));
  const top = ground + stemH;

  const abs = (style: ViewStyle): ViewStyle => ({ position: 'absolute', ...style });
  const circle = (x: number, y: number, d: number, color: string, key: string) => (
    <View
      key={key}
      style={abs({
        left: x - d / 2,
        bottom: y - d / 2,
        width: d,
        height: d,
        borderRadius: d / 2,
        backgroundColor: color,
      })}
    />
  );
  const flower = (x: number, y: number, d: number, key: string) => (
    <View key={key} style={abs({ left: 0, bottom: 0, width: S, height: S })} pointerEvents="none">
      {[0, 1, 2, 3, 4].map((i) => {
        const a = (i / 5) * Math.PI * 2 - Math.PI / 2;
        return circle(x + Math.cos(a) * d * 0.55, y + Math.sin(a) * d * 0.55, d * 0.62, bloom, `p${i}`);
      })}
      {circle(x, y, d * 0.5, bloomCenter, 'c')}
    </View>
  );

  return (
    <Animated.View
      style={[{ width: S, height: S, transform: [{ scale: grow }] }, style]}
      accessible
      accessibilityRole="image"
      accessibilityLabel={`Your plant, level ${level}`}
      testID="plant"
    >
      {/* Stem or trunk */}
      {stemH > 0 ? (
        <View
          style={abs({
            left: S / 2 - (isTree ? S * 0.035 : S * 0.016),
            bottom: ground - 2,
            width: isTree ? S * 0.07 : S * 0.032,
            height: stemH + 2,
            borderRadius: S * 0.02,
            backgroundColor: isTree ? trunk : stem,
          })}
        />
      ) : null}

      {/* Leaves along the stem, alternating sides */}
      {Array.from({ length: leaves }, (_, i) => {
        const y = ground + stemH * (0.3 + (0.62 * (i + 1)) / (leaves + 0.5));
        const left = i % 2 === 0;
        const w = S * (0.17 + Math.min(level, 8) * 0.006);
        const h = w * 0.48;
        return (
          <View
            key={`l${i}`}
            style={abs({
              left: left ? S / 2 - w + S * 0.01 : S / 2 - S * 0.01,
              bottom: y - h / 2,
              width: w,
              height: h,
              borderTopLeftRadius: left ? h : h * 0.2,
              borderBottomRightRadius: left ? h : h * 0.2,
              borderTopRightRadius: left ? h * 0.2 : h,
              borderBottomLeftRadius: left ? h * 0.2 : h,
              backgroundColor: i % 3 === 1 ? leafAlt : leaf,
              transform: [{ rotate: left ? '-22deg' : '22deg' }],
            })}
          />
        );
      })}

      {/* Seed */}
      {level <= 1
        ? [
            <View
              key="seed"
              style={abs({
                left: S / 2 - S * 0.05,
                bottom: ground - S * 0.01,
                width: S * 0.1,
                height: S * 0.065,
                borderRadius: S * 0.04,
                backgroundColor: trunk,
              })}
            />,
            <View
              key="nub"
              style={abs({
                left: S / 2 - S * 0.008,
                bottom: ground + S * 0.045,
                width: S * 0.03,
                height: S * 0.05,
                borderTopLeftRadius: S * 0.03,
                borderTopRightRadius: S * 0.002,
                backgroundColor: leaf,
                transform: [{ rotate: '-20deg' }],
              })}
            />,
          ]
        : null}

      {/* Bud, then flowers */}
      {level === 6 ? circle(S / 2, top + S * 0.03, S * 0.08, bloom, 'bud') : null}
      {level >= 7 && !isTree ? flower(S / 2, top + S * 0.03, S * 0.13, 'f1') : null}
      {level >= 9 && !isTree ? flower(S / 2 - S * 0.17, ground + stemH * 0.62, S * 0.09, 'f2') : null}

      {/* Tree canopy and blossoms */}
      {isTree
        ? [
            circle(S / 2 - S * 0.14, top + S * 0.06, S * 0.3, leafAlt, 'k1'),
            circle(S / 2 + S * 0.14, top + S * 0.06, S * 0.3, leafAlt, 'k2'),
            circle(S / 2, top + S * 0.16, S * (level >= 13 ? 0.42 : 0.36), leaf, 'k3'),
            ...(level >= 12
              ? [
                  circle(S / 2 - S * 0.12, top + S * 0.2, S * 0.05, bloom, 'b1'),
                  circle(S / 2 + S * 0.1, top + S * 0.24, S * 0.05, bloom, 'b2'),
                  circle(S / 2 + S * 0.02, top + S * 0.08, S * 0.05, bloom, 'b3'),
                ]
              : []),
            ...(level >= 14
              ? [
                  circle(S / 2 - S * 0.2, top + S * 0.02, S * 0.045, bloomCenter, 'b4'),
                  circle(S / 2 + S * 0.22, top + S * 0.08, S * 0.045, bloomCenter, 'b5'),
                ]
              : []),
          ]
        : null}

      {/* Pot */}
      <View
        style={abs({
          left: (S - potW) / 2 + S * 0.02,
          bottom: 0,
          width: potW - S * 0.04,
          height: potH,
          borderBottomLeftRadius: S * 0.07,
          borderBottomRightRadius: S * 0.07,
          backgroundColor: pot,
        })}
      />
      <View
        style={abs({
          left: (S - potW) / 2 - S * 0.02,
          bottom: potH - S * 0.055,
          width: potW + S * 0.04,
          height: S * 0.07,
          borderRadius: S * 0.025,
          backgroundColor: potRim,
        })}
      />
      <View
        style={[
          styles.soil,
          abs({
            left: (S - potW) / 2 + S * 0.01,
            bottom: potH - S * 0.012,
            width: potW - S * 0.02,
            height: S * 0.025,
            backgroundColor: soil,
          }),
        ]}
      />
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  soil: { borderRadius: 4 },
});
