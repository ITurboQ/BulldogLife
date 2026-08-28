/**
 * Screen 3 of the first-run flow: the name.
 *
 * The only free text the app ever stores about anything, and it stays in the local database. It is
 * not a user account, not a display name, and nothing is validated against a server because there
 * is no server.
 *
 * Writing the pet is also what sets the onboarding flag, so the flow cannot half-complete: until
 * this button is pressed, reopening the app starts at Welcome again.
 */

import { useLocalSearchParams, useRouter } from 'expo-router';
import { Heart } from 'lucide-react-native';
import React, { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Bulldog } from '@/components/bulldog/Bulldog';
import { Field } from '@/components/ui/Field';
import { HeartButton } from '@/components/ui/HeartButton';
import { Screen } from '@/components/ui/Screen';
import { Text } from '@/components/ui/Text';
import { usePet } from '@/features/pet/PetProvider';
import { coatVariants } from '@/theme/itemPalette';
import { useTheme } from '@/theme/ThemeProvider';

const MAX_NAME = 18;

export default function NamePet(): React.ReactElement {
  const router = useRouter();
  const theme = useTheme();
  const { createPet } = usePet();
  const params = useLocalSearchParams<{ variant?: string }>();

  const variant = coatVariants.some((coat) => coat.id === params.variant)
    ? (params.variant as string)
    : coatVariants[0]!.id;

  const [name, setName] = useState('');
  const [saving, setSaving] = useState(false);

  const trimmed = name.trim();
  const canSave = trimmed.length > 0 && !saving;

  const save = async (): Promise<void> => {
    if (!canSave) return;
    setSaving(true);
    await createPet(trimmed, variant);
    router.replace('/(tabs)');
  };

  return (
    <Screen testID="screen-name">
      <View style={styles.header}>
        <Text variant="h1">Give your new friend a name</Text>
        <Text variant="body" tone="muted">
          You can be sentimental about this. Nobody else will ever see it.
        </Text>
      </View>

      <View style={styles.portrait}>
        <Bulldog variant={variant} size={190} showScene={false} />
      </View>

      <Field
        value={name}
        onChangeText={setName}
        label="Name"
        placeholder="Biscuit"
        maxLength={MAX_NAME}
        autoFocus
        onSubmitEditing={() => void save()}
        hint={`${trimmed.length} of ${MAX_NAME} characters`}
        testID="name-input"
      />

      <View style={styles.action}>
        <HeartButton
          label="START HERE"
          caption={canSave ? undefined : 'Pick a name first'}
          size={104}
          disabled={!canSave}
          onPress={() => void save()}
          icon={<Heart size={30} color={theme.colors.onAccent} strokeWidth={2} />}
          testID="name-confirm"
        />
        <Text variant="small" tone="faint" align="center">
          Your little world starts here.
        </Text>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: { gap: 6, marginBottom: 10 },
  portrait: { alignItems: 'center', marginBottom: 6 },
  action: { alignItems: 'center', gap: 10, marginTop: 26 },
});
