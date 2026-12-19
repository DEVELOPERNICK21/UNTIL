/**
 * The widgets draw Ember in Swift and Kotlin, which cannot import the app's pose rules. These tests
 * read the native sources and check they pick the same picture as the app for every moment of the
 * day, so changing src/shared/ui/emberPose.ts alone cannot leave a widget behind.
 */
import * as fs from 'fs';
import * as path from 'path';
import { restingPose } from '../src/shared/ui/emberPose';
import { emberVitals } from '../src/shared/ui/emberTime';

const read = (file: string) => fs.readFileSync(path.join(__dirname, '..', file), 'utf8');
const exists = (file: string) => fs.existsSync(path.join(__dirname, '..', file));
const cap = (word: string) => word[0].toUpperCase() + word.slice(1);

type Rule = { op: string; limit: number; pose: string };

/** Turns "if p >= x → pose" rules, in source order, into the function they describe. */
function evaluate(rules: Rule[], fallback: string, p: number): string {
  const hit = rules.find(rule => (rule.op === '<' ? p < rule.limit : p >= rule.limit));
  return (hit ? hit.pose : fallback).toLowerCase();
}

function block(source: string, start: string, end: string): string {
  const from = source.indexOf(start);
  const to = source.indexOf(end, from);
  expect(from).toBeGreaterThan(-1);
  expect(to).toBeGreaterThan(from);
  return source.slice(from, to);
}

function parse(source: string, rule: RegExp, last: RegExp) {
  const rules = [...source.matchAll(rule)].map(m => ({ op: m[1], limit: Number(m[2]), pose: m[3] }));
  const fallback = source.match(last)?.[1];
  expect(rules.length).toBeGreaterThan(0);
  expect(fallback).toBeDefined();
  return { rules, fallback: fallback as string };
}

// Every half percent of the day, which includes every boundary.
const MOMENTS = Array.from({ length: 201 }, (_, i) => i / 200);
const appPose = (p: number) => {
  const vitals = emberVitals(p);
  return restingPose(vitals.mood, vitals.sleepy);
};
const RESTING = [...new Set(MOMENTS.map(appPose))];

describe('iOS widgets', () => {
  const swift = read('ios/UNTILWidgets/UNTILWidgets.swift');

  test('pick the same pose as the app all day', () => {
    const { rules, fallback } = parse(
      block(swift, 'static func imageName(progress: Double)', 'private struct EmberGlyph'),
      /if p (<|>=) ([\d.]+) \{ return "Ember(\w+)" \}/g,
      /\n\s*return "Ember(\w+)"/,
    );
    for (const p of MOMENTS) {
      expect([p, evaluate(rules, fallback, p)]).toEqual([p, appPose(p)]);
    }
  });

  test('have a picture for every pose, inside the widget target', () => {
    for (const pose of RESTING) {
      expect(
        exists(`ios/UNTILWidgets/Assets.xcassets/Ember${cap(pose)}.imageset/ember_${pose}@3x.png`),
      ).toBe(true);
    }
    expect(read('ios/UNTIL.xcodeproj/project.pbxproj')).toContain(
      '/* Assets.xcassets in Resources */,',
    );
  });
});

describe('Android widgets', () => {
  const kotlin = read('android/app/src/main/java/app/until/time/UNTILWidgetWorker.kt');

  test('pick the same pose as the app all day', () => {
    const { rules, fallback } = parse(
      block(kotlin, 'private fun emberPoseRes', 'private fun emberGlowColor'),
      /p (<|>=) ([\d.]+) -> R\.drawable\.ember_(\w+)/g,
      /else -> R\.drawable\.ember_(\w+)/,
    );
    for (const p of MOMENTS) {
      expect([p, evaluate(rules, fallback, p)]).toEqual([p, appPose(p)]);
    }
  });

  test('have a picture for every pose', () => {
    for (const pose of RESTING) {
      expect(exists(`android/app/src/main/res/drawable-nodpi/ember_${pose}.webp`)).toBe(true);
    }
  });
});

describe('website companion', () => {
  test('has every picture it names', () => {
    const source = read('website/src/components/EmberCompanion.tsx');
    const poses = [...source.matchAll(/'(wave|happy|idle|proud|calm|cheer|sleepy|curious)'/g)].map(
      m => m[1],
    );
    expect(poses.length).toBeGreaterThan(0);
    for (const pose of poses) {
      expect(exists(`website/public/images/ember/ember-${pose}.webp`)).toBe(true);
    }
  });
});
