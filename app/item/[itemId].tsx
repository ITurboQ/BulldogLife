/**
 * One item, previewed on the actual dog.
 *
 * The wardrobe grid answers "what is there"; this answers "what would it look like". The bulldog
 * below is drawn wearing everything currently equipped plus this item in its own slot, so a hat is
 * shown replacing the hat you already have rather than in isolation.
 */

import { useLocalSearchParams, useRouter } from 'expo-router';
import { ArrowLeft, Coins, Star } from 'lucide-react-native';
import React from 'react';
import { StyleSheet, View } from 'react-native';

import { Bulldog } from '@/components/bulldog/Bulldog';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Screen } from '@/components/ui/Screen';
import { ListError } from '@/components/ui/states';
import { Text } from '@/components/ui/Text';
import { CATEGORY_LABEL, SLOT_LABEL } from '@/content/catalog';
import { usePet, useEquipped } from '@/features/pet/PetProvider';
import { useTheme } from '@/theme/ThemeProvider';

export default function ItemDetail(): React.ReactElement {
  const theme = useTheme();
  const router = useRouter();
  const { itemId } = useLocalSearchParams<{ itemId: string }>();
  const { pet, wardrobe, buy, toggleEquip, toggleFavorite } = usePet();
  const equipped = useEquipped();

  const item = wardrobe.find((entry) => entry.id === itemId);

  if (!item || !pet) {
    return (
      <Screen testID="screen-item">
        <ListError message="That item is not in the wardrobe." onRetry={() => router.back()} />
      </Screen>
    );
  }

  const affordable = pet.coins >= item.cost;
  const preview = { ...equipped, [item.slot]: item };

  return (
    <Screen testID="screen-item">
      <Button
        label="Back"
        variant="ghost"
        fullWidth={false}
        onPress={() => router.back()}
        icon={<ArrowLeft size={17} color={theme.colors.textMuted} strokeWidth={2} />}
        style={styles.back}
      />

      <View style={styles.stage}>
        <Bulldog variant={pet.variant} size={240} equipped={preview} />
      </View>

      <Card variant="plain" padding="lg" style={styles.card}>
        <View style={styles.titleRow}>
          <View style={styles.title}>
            <Text variant="label" tone="muted">
              {CATEGORY_LABEL[item.category].toUpperCase()}
            </Text>
            <Text variant="h1">{item.name}</Text>
          </View>

          {item.favorite && <Star size={20} color={theme.colors.gold} fill={theme.colors.gold} strokeWidth={2} />}
        </View>

        <Text variant="body" tone="muted">
          {item.description}
        </Text>

        <View style={styles.meta}>
          <Text variant="small" tone="faint">
            {SLOT_LABEL[item.slot]}
          </Text>
          {!item.owned && (
            <View style={styles.price}>
              <Coins size={15} color={theme.colors.goldDeep} strokeWidth={2} />
              <Text variant="smallStrong" tone="gold">
                {item.cost}
              </Text>
            </View>
          )}
        </View>

        <View style={styles.actions}>
          {item.owned ? (
            <Button
              label={item.equipped ? 'Take it off' : 'Put it on'}
              onPress={() => void toggleEquip(item)}
              variant={item.equipped ? 'secondary' : 'primary'}
              testID="item-equip"
            />
          ) : (
            <Button
              label={affordable ? `Unlock for ${item.cost}` : `You need ${item.cost - pet.coins} more`}
              onPress={() => void buy(item)}
              disabled={!affordable}
              testID="item-buy"
            />
          )}

          <Button
            label={item.favorite ? 'Remove from favorites' : 'Add to favorites'}
            variant="secondary"
            onPress={() => void toggleFavorite(item)}
            icon={
              <Star
                size={16}
                color={theme.colors.gold}
                fill={item.favorite ? theme.colors.gold : 'transparent'}
                strokeWidth={2}
              />
            }
            testID="item-favorite"
          />
        </View>
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  back: { alignSelf: 'flex-start', paddingHorizontal: 0 },
  stage: { alignItems: 'center', marginVertical: 6 },
  card: { gap: 12 },
  titleRow: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between' },
  title: { gap: 2, flexShrink: 1 },
  meta: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  price: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  actions: { gap: 9, marginTop: 4 },
});
