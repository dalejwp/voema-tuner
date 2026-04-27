/**
 * Bilinear interpolation on a 2D array (rows x cols).
 * x indexes columns (0 to cols-1), y indexes rows (0 to rows-1).
 * Fractional coordinates are interpolated between the four surrounding cells.
 *
 * @param {number[][]} table - 2D array [row][col]
 * @param {number} x - fractional column index
 * @param {number} y - fractional row index
 * @returns {number}
 */
export function bilinearInterpolate(table, x, y) {
  const rows = table.length;
  const cols = table[0].length;

  const x0 = Math.max(0, Math.min(cols - 2, Math.floor(x)));
  const x1 = x0 + 1;
  const y0 = Math.max(0, Math.min(rows - 2, Math.floor(y)));
  const y1 = y0 + 1;

  const tx = Math.max(0, Math.min(1, x - x0));
  const ty = Math.max(0, Math.min(1, y - y0));

  const v00 = table[y0][x0];
  const v10 = table[y0][x1];
  const v01 = table[y1][x0];
  const v11 = table[y1][x1];

  const top = v00 * (1 - tx) + v10 * tx;
  const bottom = v01 * (1 - tx) + v11 * tx;

  return top * (1 - ty) + bottom * ty;
}

/**
 * Smooth selected cells in a 2D table by averaging them with their
 * immediate neighbors (up/down/left/right). Non-selected cells are
 * used as read-only sources; only selected cells are updated.
 *
 * @param {number[][]} table - original 2D array [row][col]
 * @param {Array<{row: number, col: number}>} selectedCells
 * @returns {number[][]} new table with smoothed values
 */
export function smoothCells(table, selectedCells) {
  if (!selectedCells || selectedCells.length === 0) return table;

  const rows = table.length;
  const cols = table[0].length;

  const selectedSet = new Set(selectedCells.map(({ row, col }) => `${row},${col}`));

  const result = table.map((row) => [...row]);

  for (const { row, col } of selectedCells) {
    if (row < 0 || row >= rows || col < 0 || col >= cols) continue;

    const neighbors = [
      [row - 1, col],
      [row + 1, col],
      [row, col - 1],
      [row, col + 1],
    ].filter(([r, c]) => r >= 0 && r < rows && c >= 0 && c < cols);

    const sum = neighbors.reduce((acc, [r, c]) => acc + table[r][c], table[row][col]);
    result[row][col] = sum / (neighbors.length + 1);
  }

  return result;
}

/**
 * Multiply all values in a 2D table by a scalar factor.
 *
 * @param {number[][]} table
 * @param {number} factor
 * @returns {number[][]}
 */
export function scaleTable(table, factor) {
  return table.map((row) => row.map((cell) => cell * factor));
}

/**
 * Clamp all values in a 2D table between min and max.
 *
 * @param {number[][]} table
 * @param {number} min
 * @param {number} max
 * @returns {number[][]}
 */
export function clampTable(table, min, max) {
  return table.map((row) => row.map((cell) => Math.max(min, Math.min(max, cell))));
}
