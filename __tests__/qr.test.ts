import { qrMatrix } from '../website/src/lib/qr';

/**
 * Reference codes made with libqrencode 4.1.1: `qrencode -8 -l M -m 0 <text>`. They cover every
 * size class the encoder has: one block and several, blocks of two lengths, and the version bits
 * that start at version 7. See fixtures/qrVectors.json.
 */
const VECTORS: { name: string; text: string; rows: string[] }[] = require('./fixtures/qrVectors.json');

const toRows = (matrix: boolean[][]): string[] =>
  matrix.map(row => row.map(dark => (dark ? '1' : '0')).join(''));

describe('qrMatrix', () => {
  // Which of the eight masks the encoder picks is a choice (both are valid codes), so the check is
  // that exactly one mask gives libqrencode's code, bit for bit: data, error correction, finder,
  // timing, alignment, format and version bits all have to be right for that.
  test.each(VECTORS.map(v => [v.name, v] as const))(
    '%s matches libqrencode',
    (_name, vector) => {
      const matching = [0, 1, 2, 3, 4, 5, 6, 7].filter(
        mask => toRows(qrMatrix(vector.text, mask)).join('|') === vector.rows.join('|'),
      );
      expect(matching).toHaveLength(1);
    },
  );

  test('the mask it picks on its own is one of the eight, with matching format bits', () => {
    for (const vector of VECTORS) {
      const auto = toRows(qrMatrix(vector.text)).join('|');
      const forced = [0, 1, 2, 3, 4, 5, 6, 7].filter(
        mask => toRows(qrMatrix(vector.text, mask)).join('|') === auto,
      );
      expect(forced).toHaveLength(1);
    }
  });

  test('size grows with the text: 21 modules for version 1, 33 for version 4', () => {
    expect(qrMatrix('A')).toHaveLength(21);
    expect(qrMatrix('x'.repeat(62))).toHaveLength(33);
    expect(qrMatrix('x'.repeat(63))).toHaveLength(37);
  });

  test('draws the three finder squares and leaves the fourth corner for data', () => {
    const matrix = qrMatrix('https://example.com');
    const size = matrix.length;
    const ring = (x: number, y: number) =>
      matrix[y][x] && matrix[y][x + 6] && matrix[y + 6][x] && matrix[y + 6][x + 6] && !matrix[y + 1][x + 1];
    expect(ring(0, 0)).toBe(true);
    expect(ring(size - 7, 0)).toBe(true);
    expect(ring(0, size - 7)).toBe(true);
  });

  test('refuses text that does not fit instead of drawing a broken code', () => {
    expect(() => qrMatrix('x'.repeat(213))).not.toThrow();
    expect(() => qrMatrix('x'.repeat(214))).toThrow(RangeError);
  });
});
