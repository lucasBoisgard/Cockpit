function clipboardHost() {
  const modals = [...document.querySelectorAll('dialog[open]')].filter((d) => { try { return d.matches(':modal'); } catch { return true; } });
  return modals.pop() || document.body;
}

function copyWithSelection(text) {
  const previous = document.activeElement;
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
  previous?.focus?.({ preventScroll: true });
  return ok;
}

function copyByHand(text) {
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
