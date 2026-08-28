/**
 * Wardrobe and shop.
 *
 * Search, category filter, sort and a favourites view, all working against the same list. Tapping
 * an item you do not own spends coins on it; tapping one you do own puts it on or takes it off,
 * and the dog on the Home screen is wearing it before you get back there.
 *
 * Coins come only from caring for the dog. There is no way to buy them, no currency pack, no
 * timer to skip — which is what keeps a shop screen clear of Play's payments policy entirely.
 */

import { useRouter } from 'expo-router';
import { ArrowDownUp, Coins, Info, Search, Shirt, Star } from 'lucide-react-native';
import React, { useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { ItemPreview } from '@/components/bulldog/ItemPreview';
import { Card } from '@/components/ui/Card';
import { Chip } from '@/components/ui/Chip';
import { Field } from '@/components/ui/Field';
import { PressableScale } from '@/components/ui/motion';
import { Screen } from '@/components/ui/Screen';
import { ListEmpty } from '@/components/ui/states';
import { Text } from '@/components/ui/Text';
import { CATEGORY_LABEL } from '@/content/catalog';
import { usePet } from '@/features/pet/PetProvider';
import type { ItemCategory, WardrobeItem } from '@/domain/types';
import { useLayout } from '@/hooks/useLayout';
import { useTheme } from '@/theme/ThemeProvider';

type Filter = 'all' | ItemCategory | 'favorites';
type Sort = 'name' | 'cost' | 'owned';

const FILTERS: Filter[] = ['all', 'clothes', 'accessories', 'toys', 'decor', 'favorites'];
const SORT_LABEL: Record<Sort, string> = { name: 'Name', cost: 'Cost', owned: 'Owned' };

export default function Wardrobe(): React.ReactElement {
  const theme = useTheme();
  const router = useRouter();
  const { pet, wardrobe, buy, toggleEquip, toggleFavorite } = usePet();
  const { contentWidth, gridColumns } = useLayout();

  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<Filter>('all');
  const [sort, setSort] = useState<Sort>('name');
  const [notice, setNotice] = useState<string | null>(null);

  const gap = theme.spacing.md;
  const tileWidth = (contentWidth - gap * (gridColumns - 1)) / gridColumns;

  const visible = useMemo(() => {
    const needle = query.trim().toLowerCase();

    const filtered = wardrobe.filter((item) => {
      if (filter === 'favorites' && !item.favorite) return false;
      if (filter !== 'all' && filter !== 'favorites' && item.category !== filter) return false;
      if (needle.length > 0 && !item.name.toLowerCase().includes(needle)) return false;
      return true;
    });

    return [...filtered].sort((a, b) => {
      if (sort === 'cost') return a.cost - b.cost;
      // Owned first, then the cheapest of what is still locked — which is the next thing you can
      // realistically afford, rather than an alphabetical list of things you cannot.
      if (sort === 'owned' && a.owned !== b.owned) return a.owned ? -1 : 1;
      if (sort === 'owned') return a.cost - b.cost;
      return a.name.localeCompare(b.name);
    });
  }, [wardrobe, query, filter, sort]);

  const onTap = async (item: WardrobeItem): Promise<void> => {
    if (item.owned) {
      await toggleEquip(item);
      setNotice(null);
      return;
    }

    const bought = await buy(item);
    setNotice(
      bought
        ? `${item.name} is yours. Tap it again to put it on.`
        : `${item.name} costs ${item.cost}. Care for your bulldog to earn more.`,
    );
  };

  const owned = wardrobe.filter((item) => item.owned).length;

  return (
    <Screen bottomInset={12} testID="screen-wardrobe">
      <View style={styles.header}>
        <View style={styles.headerText}>
          <Text variant="h1">Wardrobe</Text>
          <Text variant="body" tone="muted">
            {owned} of {wardrobe.length} unlocked
          </Text>
        </View>

        <Card variant="accent" padding="sm" style={styles.coins}>
          <Coins size={17} color={theme.colors.goldDeep} strokeWidth={2} />
          <Text variant="bodyStrong" tone="gold">
            {pet?.coins ?? 0}
          </Text>
        </Card>
      </View>

      <Field
        value={query}
        onChangeText={setQuery}
        placeholder="Search the wardrobe"
        icon={<Search size={18} color={theme.colors.textFaint} strokeWidth={2} />}
        style={styles.search}
        testID="wardrobe-search"
      />

      <View style={styles.chips}>
        {FILTERS.map((option) => (
          <Chip
            key={option}
            label={
              option === 'all'
                ? 'All'
                : option === 'favorites'
                  ? 'Favorites'
                  : CATEGORY_LABEL[option]
            }
            selected={filter === option}
            onPress={() => setFilter(option)}
            icon={
              option === 'favorites' ? (
                <Star
                  size={13}
                  color={filter === option ? theme.colors.onAccent : theme.colors.textMuted}
                  strokeWidth={2}
                />
              ) : undefined
            }
            testID={`filter-${option}`}
          />
        ))}
      </View>

      <View style={styles.chips}>
        {(Object.keys(SORT_LABEL) as Sort[]).map((option) => (
          <Chip
            key={option}
            label={SORT_LABEL[option]}
            selected={sort === option}
            onPress={() => setSort(option)}
            icon={
              <ArrowDownUp
                size={13}
                color={sort === option ? theme.colors.onAccent : theme.colors.textMuted}
                strokeWidth={2}
              />
            }
            testID={`sort-${option}`}
          />
        ))}
      </View>

      {notice && (
        <Card variant="sunken" padding="sm" style={styles.notice}>
          <Text variant="small" tone="muted" align="center">
            {notice}
          </Text>
        </Card>
      )}

      {visible.length === 0 ? (
        <View style={styles.emptyWrap}>
          <ListEmpty
            icon={
              filter === 'favorites' ? (
                <Star size={22} color={theme.colors.accentDeep} strokeWidth={2} />
              ) : (
                <Shirt size={22} color={theme.colors.accentDeep} strokeWidth={2} />
              )
            }
            title={filter === 'favorites' ? 'No favorites yet' : 'Nothing matches'}
            message={
              filter === 'favorites'
                ? 'Tap the star on anything you like and it will collect here.'
                : 'Try a different search, or clear the filters.'
            }
            actionLabel={filter === 'all' && query.length === 0 ? undefined : 'Show everything'}
            onAction={() => {
              setFilter('all');
              setQuery('');
            }}
          />
        </View>
      ) : (
        <View style={[styles.grid, { gap }]}>
          {visible.map((item) => (
            <View key={item.id} style={{ width: tileWidth }}>
              <PressableScale
                onPress={() => void onTap(item)}
                accessibilityRole="button"
                accessibilityLabel={
                  item.owned
                    ? `${item.name}, ${item.equipped ? 'equipped' : 'owned'}`
                    : `${item.name}, ${item.cost} coins`
                }
                testID={`item-${item.id}`}
              >
                <Card
                  variant={item.equipped ? 'accent' : item.owned ? 'plain' : 'outline'}
                  padding="sm"
                  style={styles.tile}
                >
                  <View style={styles.tileTop}>
                    <PressableScale
                      onPress={() => void toggleFavorite(item)}
                      accessibilityRole="button"
                      accessibilityLabel={
                        item.favorite ? `Unfavorite ${item.name}` : `Favorite ${item.name}`
                      }
                      testID={`favorite-${item.id}`}
                      style={styles.corner}
                    >
                      <Star
                        size={17}
                        color={item.favorite ? theme.colors.gold : theme.colors.textFaint}
                        fill={item.favorite ? theme.colors.gold : 'transparent'}
                        strokeWidth={2}
                      />
                    </PressableScale>

                    <PressableScale
                      onPress={() => router.push(`/item/${item.id}`)}
                      accessibilityRole="button"
                      accessibilityLabel={`About ${item.name}`}
                      testID={`info-${item.id}`}
                      style={styles.corner}
                    >
                      <Info size={16} color={theme.colors.textFaint} strokeWidth={2} />
                    </PressableScale>
                  </View>

                  <ItemPreview item={item} width={tileWidth - theme.spacing.xxl} />

                  <Text variant="smallStrong" align="center" numberOfLines={1}>
                    {item.name}
                  </Text>

                  {item.owned ? (
                    <Text variant="small" tone={item.equipped ? 'accent' : 'muted'}>
                      {item.equipped ? 'Wearing' : 'Tap to wear'}
                    </Text>
                  ) : (
                    <View style={styles.price}>
                      <Coins size={13} color={theme.colors.goldDeep} strokeWidth={2} />
                      <Text variant="small" tone="gold">
                        {item.cost}
                      </Text>
                    </View>
                  )}
                </Card>
              </PressableScale>
            </View>
          ))}
        </View>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between' },
  headerText: { gap: 2 },
  coins: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  search: { marginTop: 14 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 10 },
  notice: { marginTop: 12 },
  emptyWrap: { marginTop: 18 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', marginTop: 16 },
  tile: { alignItems: 'center', gap: 4 },
  tileTop: { flexDirection: 'row', justifyContent: 'space-between', alignSelf: 'stretch' },
  corner: { padding: 2 },
  price: { flexDirection: 'row', alignItems: 'center', gap: 4 },
});
