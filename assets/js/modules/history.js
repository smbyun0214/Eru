import { computeLineDiff, createDiffBlock } from './diff.js';

function closePopover() {
  const trigger = document.querySelector('[data-history-trigger]');
  const popover = document.querySelector('[data-history-popover]');
  if (popover && !popover.hidden) {
    popover.hidden = true;
    trigger?.setAttribute('aria-expanded', 'false');
  }
}

let lastFocused = null;

function closeCompareOverlay() {
  const overlay = document.getElementById('revision-compare-overlay');
  if (overlay && !overlay.hidden) {
    overlay.hidden = true;
    document.body.style.overflow = '';
    lastFocused?.focus?.();
    lastFocused = null;
    return true;
  }
  return false;
}

export function bindGlobalHistoryDismiss() {
  document.addEventListener('click', (e) => {
    const trigger = document.querySelector('[data-history-trigger]');
    const popover = document.querySelector('[data-history-popover]');
    if (popover && !popover.hidden && !popover.contains(e.target) && !trigger?.contains(e.target)) {
      closePopover();
    }
  });

  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    if (closeCompareOverlay()) return;
    closePopover();
  });
}

export function initHistory() {
  const trigger = document.querySelector('[data-history-trigger]');
  const popover = document.querySelector('[data-history-popover]');
  if (trigger && popover) {
    trigger.addEventListener('click', (e) => {
      e.stopPropagation();
      const open = popover.hidden;
      popover.hidden = !open;
      trigger.setAttribute('aria-expanded', String(open));
    });
  }

  const overlay = document.getElementById('revision-compare-overlay');
  if (!overlay) return;

  const container = overlay.querySelector('[data-compare-container]');
  const modeBtns = overlay.querySelectorAll('[data-compare-mode]');
  const splitView = overlay.querySelector('[data-compare-split]');
  const unifiedView = overlay.querySelector('[data-compare-unified]');
  const leftSelect = overlay.querySelector('[data-compare-left-select]');
  const rightSelect = overlay.querySelector('[data-compare-right-select]');
  const dataEl = overlay.querySelector('[data-history-json]');

  const labels = {
    prev: overlay.dataset.labelPrev || 'Previous',
    latest: overlay.dataset.labelLatest || 'Latest',
    latestBadge: overlay.dataset.labelLatestBadge || '(Latest)',
    unified: overlay.dataset.labelUnified || 'Unified Diff',
    updated: overlay.dataset.labelUpdated || 'updated',
    para: overlay.dataset.labelPara || 'para',
    del: overlay.dataset.labelDel || '− Removed',
    add: overlay.dataset.labelAdd || '+ Added',
  };

  let revisions = [];
  try {
    revisions = JSON.parse(dataEl?.textContent || '[]');
  } catch {
    revisions = [];
  }

  const makeEqParagraph = (text) => {
    const p = document.createElement('p');
    p.className = 'diff-eq';
    p.textContent = text;
    return p;
  };

  const render = () => {
    if (!revisions.length || !leftSelect || !rightSelect) return;
    const leftIdx = Number(leftSelect.value);
    const rightIdx = Number(rightSelect.value);
    const left = revisions[leftIdx] || revisions[0];
    const right = revisions[rightIdx] || revisions[0];

    const leftTitleEl = overlay.querySelector('[data-left-title]');
    const rightTitleEl = overlay.querySelector('[data-right-title]');
    if (leftTitleEl) {
      leftTitleEl.textContent = `${leftIdx === 0 ? labels.latest : labels.prev} · ${left.version || ''} (${left.date || ''})`.trim();
      leftTitleEl.classList.toggle('is-latest', leftIdx === 0);
    }
    if (rightTitleEl) {
      rightTitleEl.textContent = `${rightIdx === 0 ? labels.latest : labels.prev} · ${right.version || ''} (${right.date || ''})`.trim();
      rightTitleEl.classList.toggle('is-latest', rightIdx === 0);
    }

    const unifiedTitleEl = overlay.querySelector('[data-unified-title]');
    const unifiedDateEl = overlay.querySelector('[data-unified-date]');
    if (unifiedTitleEl) {
      const rightSuffix = rightIdx === 0 ? ` ${labels.latestBadge}` : '';
      unifiedTitleEl.textContent = `${labels.unified} · ${left.version || ''} → ${right.version || ''}${rightSuffix}`;
    }
    if (unifiedDateEl) {
      unifiedDateEl.textContent = right.date ? `${right.date} ${labels.updated}` : '';
    }

    const ops = computeLineDiff(left.body || left.summary || '', right.body || right.summary || '');
    const addCount = ops.filter((op) => op.type === 'add').length;
    const delCount = ops.filter((op) => op.type === 'del').length;
    const statsEl = overlay.querySelector('[data-compare-stats]');
    if (statsEl) {
      statsEl.innerHTML = '';
      if (addCount > 0) {
        const addSpan = document.createElement('span');
        addSpan.className = 'compare-stat compare-stat--add';
        addSpan.textContent = `+${addCount} ${labels.para}`;
        statsEl.appendChild(addSpan);
      }
      if (delCount > 0) {
        const delSpan = document.createElement('span');
        delSpan.className = 'compare-stat compare-stat--del';
        delSpan.textContent = `−${delCount} ${labels.para}`;
        statsEl.appendChild(delSpan);
      }
      statsEl.hidden = addCount === 0 && delCount === 0;
    }

    const leftBody = overlay.querySelector('[data-left-body]');
    const rightBody = overlay.querySelector('[data-right-body]');
    const unifiedBody = overlay.querySelector('[data-unified-body]');

    if (leftBody) {
      leftBody.innerHTML = '';
      ops.forEach((op) => {
        if (op.type === 'eq') {
          leftBody.appendChild(makeEqParagraph(op.text));
        } else if (op.type === 'del') {
          leftBody.appendChild(createDiffBlock('del', labels.del, op.text));
        }
      });
    }
    if (rightBody) {
      rightBody.innerHTML = '';
      ops.forEach((op) => {
        if (op.type === 'eq') {
          rightBody.appendChild(makeEqParagraph(op.text));
        } else if (op.type === 'add') {
          rightBody.appendChild(createDiffBlock('add', labels.add, op.text));
        }
      });
    }
    if (unifiedBody) {
      unifiedBody.innerHTML = '';
      ops.forEach((op) => {
        if (op.type === 'eq') {
          unifiedBody.appendChild(makeEqParagraph(op.text));
        } else if (op.type === 'del') {
          unifiedBody.appendChild(createDiffBlock('del', `${labels.del} (${left.version || ''})`, op.text));
        } else {
          unifiedBody.appendChild(createDiffBlock('add', `${labels.add} (${right.version || ''})`, op.text));
        }
      });
    }
  };

  document.querySelectorAll('[data-compare-index]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const idx = Number(btn.dataset.compareIndex || 0);
      lastFocused = trigger || document.activeElement;
      closePopover();
      if (leftSelect && rightSelect && revisions.length >= 2) {
        leftSelect.value = String(Math.min(idx > 0 ? idx : 1, revisions.length - 1));
        rightSelect.value = '0';
      }
      overlay.hidden = false;
      document.body.style.overflow = 'hidden';
      render();
      overlay.querySelector('[data-compare-close]')?.focus();
    });
  });

  overlay.querySelectorAll('[data-compare-close]').forEach((b) => b.addEventListener('click', closeCompareOverlay));
  overlay.addEventListener('click', (e) => {
    if (e.target === overlay) closeCompareOverlay();
  });

  modeBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const mode = btn.dataset.compareMode;
      if (container) container.dataset.mode = mode;
      modeBtns.forEach((b) => b.classList.toggle('is-active', b.dataset.compareMode === mode));
      if (splitView) splitView.hidden = mode !== 'split';
      if (unifiedView) unifiedView.hidden = mode !== 'unified';
    });
  });

  leftSelect?.addEventListener('change', render);
  rightSelect?.addEventListener('change', render);
}
