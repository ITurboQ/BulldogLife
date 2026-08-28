/**
 * Rendering smoke tests.
 *
 * These do not assert pixels — they assert that each piece renders its states without throwing and
 * puts the words on screen that the state is supposed to say. That is the class of bug worth
 * catching here: a chart with no data, an empty wardrobe filter, a mascot with an unknown coat.
 *
 * The visual sign-off happens on the emulator (PLAN.md §9), because a green suite once hid a
 * layout bug that erased every line of text.
 */

import { render, screen } from '@testing-library/react-native';
import React from 'react';

import { Bulldog } from '@/components/bulldog/Bulldog';
import { BarChart } from '@/components/charts/BarChart';
import { LineChart } from '@/components/charts/LineChart';
import { HeartButton } from '@/components/ui/HeartButton';
import { ListEmpty, ListError } from '@/components/ui/states';
import { Text } from '@/components/ui/Text';
import { ThemeProvider } from '@/theme/ThemeProvider';

function renderWithTheme(node: React.ReactElement) {
  return render(<ThemeProvider>{node}</ThemeProvider>);
}

describe('Text', () => {
  it('renders its children', () => {
    renderWithTheme(<Text>Good dog</Text>);
    expect(screen.getByText('Good dog')).toBeTruthy();
  });
});

describe('HeartButton', () => {
  it('shows the label and the caption together', () => {
    renderWithTheme(<HeartButton label="FEED" caption="+6" onPress={() => undefined} />);

    expect(screen.getByText('FEED')).toBeTruthy();
    expect(screen.getByText('+6')).toBeTruthy();
  });

  it('reports itself as disabled while cooling down', () => {
    renderWithTheme(
      <HeartButton label="WALK" caption="in 12 min" disabled onPress={() => undefined} testID="walk" />,
    );

    expect(screen.getByTestId('walk').props.accessibilityState.disabled).toBe(true);
  });
});

describe('empty and error states', () => {
  it('offers the action that would fill an empty list', () => {
    renderWithTheme(
      <ListEmpty
        icon={null}
        title="No entries yet"
        message="Care for your bulldog and this fills in."
        actionLabel="Go to Home"
        onAction={() => undefined}
      />,
    );

    expect(screen.getByText('No entries yet')).toBeTruthy();
    expect(screen.getByText('Go to Home')).toBeTruthy();
  });

  it('always offers a retry on an error', () => {
    renderWithTheme(<ListError message="Database is locked." onRetry={() => undefined} />);

    expect(screen.getByText('Something went wrong')).toBeTruthy();
    expect(screen.getByText('Try again')).toBeTruthy();
  });
});

describe('charts', () => {
  it('draws a bar chart with no data at all', () => {
    expect(() => renderWithTheme(<BarChart bars={[]} width={300} />)).not.toThrow();
  });

  /*
   * Axis and bar labels are `<Text>` inside the SVG, which the test renderer flattens to
   * `RNSVGTSpan` without an addressable text node — so this asserts the render rather than the
   * wording. What the labels say is covered by `dates.test.ts`, and how they look is checked on
   * the emulator.
   */
  it('draws a chart containing an empty bucket without collapsing', () => {
    expect(() =>
      renderWithTheme(
        <BarChart
          bars={[
            { key: '2026-03-01', label: 'Sun', segments: [{ kind: 'feed', value: 0 }] },
            { key: '2026-03-02', label: 'Mon', segments: [{ kind: 'walk', value: 3 }] },
          ]}
          width={300}
        />,
      ),
    ).not.toThrow();
  });

  it('draws a mood line with gaps where nothing was logged', () => {
    expect(() =>
      renderWithTheme(
        <LineChart
          points={[
            { label: 'Mon', value: 4 },
            { label: 'Tue', value: null },
            { label: 'Wed', value: 2 },
          ]}
          width={300}
        />,
      ),
    ).not.toThrow();
  });
});

describe('Bulldog', () => {
  it('renders every coat variant', () => {
    for (const variant of ['cream', 'fawn', 'cocoa', 'ash', 'rose', 'ink']) {
      expect(() => renderWithTheme(<Bulldog variant={variant} size={120} />)).not.toThrow();
    }
  });

  // A coat id from an older install must not crash the Home screen.
  it('falls back to a known coat when the variant is unrecognised', () => {
    expect(() => renderWithTheme(<Bulldog variant="not-a-coat" size={120} />)).not.toThrow();
  });

  it('renders wearing an outfit', () => {
    expect(() =>
      renderWithTheme(
        <Bulldog
          variant="cream"
          size={120}
          equipped={{
            head: {
              id: 'acc-straw-hat',
              name: 'Straw Hat',
              category: 'accessories',
              slot: 'head',
              cost: 55,
              swatch: 'gold',
              description: 'Wide brim.',
              owned: true,
              favorite: false,
              equipped: true,
            },
          }}
        />,
      ),
    ).not.toThrow();
  });
});
