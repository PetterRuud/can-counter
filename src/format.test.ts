import { describe, expect, it } from 'vitest';
import { makeFormatters } from './format';

const f = makeFormatters('en-US');

describe('makeFormatters', () => {
  it('groups big counts', () => {
    expect(f.count(1408)).toBe('1,408');
  });

  it('shows litres with a decimal only while small', () => {
    expect(f.litres(0.75)).toBe('0.8 L');
    expect(f.litres(242)).toBe('242 L');
  });

  it('switches caffeine to milligrams under a gram', () => {
    expect(f.caffeine(0.24)).toBe('240 mg');
    expect(f.caffeine(7.7)).toBe('7.7 g');
    expect(f.caffeine(77.44)).toBe('77 g');
    expect(f.caffeine(0)).toBe('0 g');
  });

  it('switches stack height to centimetres under a metre', () => {
    expect(f.height(0.402)).toBe('40 cm');
    expect(f.height(129.712)).toBe('130 m');
  });

  it('keeps one decimal for the weekly pace', () => {
    expect(f.perWeek(19.25)).toBe('19.3');
    expect(f.perWeek(21)).toBe('21');
  });
});
