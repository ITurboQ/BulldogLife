/**
 * The fork: first run, or straight back to your dog.
 *
 * A redirect rather than a screen, so there is never a frame of the wrong destination. The splash
 * in `_layout.tsx` is still up while this decides.
 */

import { Redirect } from 'expo-router';
import React from 'react';

import { usePet } from '@/features/pet/PetProvider';

export default function Index(): React.ReactElement | null {
  const { status, onboarded } = usePet();

  if (status === 'loading') return null;
  return <Redirect href={onboarded ? '/(tabs)' : '/welcome'} />;
}
