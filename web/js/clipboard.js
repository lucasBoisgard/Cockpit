function isModal(dialog) {
  try { return dialog.matches(':modal'); } catch { return dialog.open; }
}

function clipboardHost() {
  const around = document.activeElement?.closest?.('dialog');
  if (around && isModal(around)) return around;
  return [...document.querySelectorAll('dialog[open]')].filter(isModal).pop() || document.body;
}

function saveSelection() {
  const el = document.activeElement;
  const field = el && typeof el.selectionStart === 'number' ? { el, start: el.selectionStart, end: el.selectionEnd } : null;
  const sel = document.getSelection();
  const ranges = sel ? Array.from({ length: sel.rangeCount }, (_, i) => sel.getRangeAt(i)) : [];
  return { el, field, ranges };
}

function restoreSelection({ el, field, ranges }) {
  el?.focus?.({ preventScroll: true });
  if (field) { try { field.el.setSelectionRange(field.start, field.end); } catch {} return; }
  const sel = document.getSelection();
  if (!sel || !ranges.length) return;
  sel.removeAllRanges();
  ranges.forEach((r) => sel.addRange(r));
}

function copyWithSelection(text) {
  const saved = saveSelection();
  const area = document.createElement('textarea');
  area.value = text;
  area.readOnly = true;
  area.className = 'clip-hidden';
  clipboardHost().appendChild(area);
  let ok = false;
  try {
    area.focus({ preventScroll: true });
    area.select();
    area.setSelectionRange(0, text.length);
    ok = document.execCommand('copy');
  } catch {
    ok = false;
  }
  area.remove();
  restoreSelection(saved);
  return ok;
}

function copyByHand(text) {
  document.querySelectorAll('dialog.clip-dialog[open]').forEach((d) => d.close());
  return new Promise((resolve) => {
    const dialog = document.createElement('dialog');
    dialog.className = 'clip-dialog';
    dialog.innerHTML = `<div class="clip-body"><p>Le navigateur bloque la copie automatique sur cette adresse. Le texte est sélectionné : appuie sur <kbd>Ctrl</kbd>+<kbd>C</kbd> (<kbd>⌘</kbd>+<kbd>C</kbd> sur Mac).</p><textarea readonly></textarea><div class="clip-actions"><button class="btn" type="button">Fermer</button></div></div>`;
    const area = dialog.querySelector('textarea');
    area.value = text;
    let copied = false;
    area.addEventListener('copy', () => { copied = true; setTimeout(() => dialog.close(), 0); });
    dialog.querySelector('button').addEventListener('click', () => dialog.close());
    dialog.addEventListener('close', () => { dialog.remove(); resolve(copied); });
    document.body.appendChild(dialog);
    dialog.showModal();
    area.focus();
    area.select();
  });
}

async function copyText(text) {
  text = String(text ?? '');
  if (window.isSecureContext && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {}
  }
  if (copyWithSelection(text)) return true;
  return copyByHand(text);
}
