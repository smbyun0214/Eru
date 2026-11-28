export function computeLineDiff(oldText, newText) {
  const a = oldText.split('\n').filter((l) => l.trim() !== '');
  const b = newText.split('\n').filter((l) => l.trim() !== '');
  const m = a.length;
  const n = b.length;
  const dp = Array.from({ length: m + 1 }, () => Array(n + 1).fill(0));

  for (let i = m - 1; i >= 0; i--) {
    for (let j = n - 1; j >= 0; j--) {
      dp[i][j] = a[i] === b[j] ? 1 + dp[i + 1][j + 1] : Math.max(dp[i + 1][j], dp[i][j + 1]);
    }
  }

  const ops = [];
  let i = 0;
  let j = 0;
  while (i < m && j < n) {
    if (a[i] === b[j]) {
      ops.push({ type: 'eq', text: a[i++] });
      j++;
    } else if (dp[i + 1][j] >= dp[i][j + 1]) {
      ops.push({ type: 'del', text: a[i++] });
    } else {
      ops.push({ type: 'add', text: b[j++] });
    }
  }
  while (i < m) ops.push({ type: 'del', text: a[i++] });
  while (j < n) ops.push({ type: 'add', text: b[j++] });
  return ops;
}

export function createDiffBlock(type, label, text) {
  const block = document.createElement('div');
  block.className = `diff-block diff-block--${type}`;
  const lbl = document.createElement('span');
  lbl.className = 'diff-label';
  lbl.textContent = label;
  const p = document.createElement('p');
  p.className = 'diff-text';
  p.textContent = text;
  block.append(lbl, p);
  return block;
}
