document.getElementById('year').textContent = new Date().getFullYear();


/* 施工写真をクリック・Enterキーで拡大表示 */
(() => {
  const photos = document.querySelectorAll('.case-image img');
  if (!photos.length) return;
  const modal = document.createElement('div');
  modal.className = 'photo-modal';
  modal.hidden = true;
  modal.setAttribute('role', 'dialog');
  modal.setAttribute('aria-modal', 'true');
  modal.setAttribute('aria-label', '施工写真の拡大表示');
  modal.innerHTML = '<button class="photo-modal-close" type="button" aria-label="閉じる">× 閉じる</button><div class="photo-modal-content"><img alt=""><div class="photo-modal-caption"></div></div>';
  document.body.appendChild(modal);
  const image = modal.querySelector('img');
  const caption = modal.querySelector('.photo-modal-caption');
  const close = modal.querySelector('button');
  let previousFocus = null;
  const closeModal = () => {
    modal.hidden = true;
    image.removeAttribute('src');
    document.body.style.overflow = '';
    if (previousFocus) previousFocus.focus();
  };
  photos.forEach(photo => {
    photo.setAttribute('tabindex', '0');
    photo.setAttribute('role', 'button');
    photo.setAttribute('aria-label', photo.alt + '（拡大表示）');
    const open = () => {
      previousFocus = document.activeElement;
      image.src = photo.currentSrc || photo.src;
      image.alt = photo.alt;
      caption.textContent = photo.alt;
      modal.hidden = false;
      document.body.style.overflow = 'hidden';
      close.focus();
    };
    photo.addEventListener('click', open);
    photo.addEventListener('keydown', event => {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        open();
      }
    });
  });
  close.addEventListener('click', closeModal);
  modal.addEventListener('click', event => { if (event.target === modal) closeModal(); });
  document.addEventListener('keydown', event => {
    if (!modal.hidden && event.key === 'Escape') closeModal();
    if (!modal.hidden && event.key === 'Tab') {
      event.preventDefault();
      close.focus();
    }
  });
})();

/* 施工事例専用ページ：分類ごとの絞り込み */
(() => {
  const filters = document.querySelectorAll('.works-filter-button');
  const projects = document.querySelectorAll('.works-project[data-categories]');
  const count = document.querySelector('.works-results-count');
  if (!filters.length || !projects.length) return;
  filters.forEach(button => button.addEventListener('click', () => {
    const category = button.dataset.filter;
    let visible = 0;
    filters.forEach(item => {
      const active = item === button;
      item.classList.toggle('is-active', active);
      item.setAttribute('aria-pressed', String(active));
    });
    projects.forEach(project => {
      const show = category === 'all' || project.dataset.categories.split(' ').includes(category);
      project.hidden = !show;
      if (show) visible++;
    });
    if (count) count.textContent = visible + '件の施工事例を表示しています';
  }));
})();

/* お問い合わせ：外部フォーム障害時に入力を保持してメール送信へ切替 */
(() => {
  const form = document.getElementById('wiztree-contact-form');
  if (!form) return;
  const submit = form.querySelector('button[type="submit"]');
  const status = document.getElementById('inquiry-send-status');
  const fallback = document.getElementById('inquiry-fallback');
  const mailButton = document.getElementById('inquiry-mailto');
  const copyButton = document.getElementById('inquiry-copy');
  const recipient = 'yasunari1517@gmail.com';

  const draft = () => {
    const data = new FormData(form);
    const name = String(data.get('お名前') || '').trim();
    const subject = '【ウィズツリーお問い合わせ】' + (name || 'お客様') + '様';
    const fields = [
      ['お問い合わせ区分', 'お問い合わせ区分'],
      ['お名前', 'お名前'],
      ['法人名・施設名', '法人名・施設名'],
      ['メールアドレス', 'email'],
      ['電話番号', '電話番号'],
      ['作業場所', '作業場所'],
      ['現場・施設の種類', '現場・施設の種類'],
      ['ご相談内容', 'ご相談内容'],
      ['ご依頼の形態', 'ご依頼の形態'],
      ['ご希望の作業時期', 'ご希望の作業時期'],
      ['ご依頼の詳細', 'ご依頼の詳細']
    ];
    const body = 'ウィズツリーへのお問い合わせ\n\n'
      + fields.map(([label, key]) => label + '：' + (String(data.get(key) || '').trim() || '未記入')).join('\n\n')
      + '\n\n（ホームページのフォームから作成）';
    return {subject, body};
  };

  const showFallback = message => {
    if (status) {
      status.hidden = false;
      status.textContent = message;
      status.className = 'inquiry-send-status inquiry-send-error';
    }
    if (fallback) fallback.hidden = false;
    if (submit) {
      submit.disabled = false;
      submit.textContent = '送信をもう一度試す →';
    }
    if (fallback) fallback.scrollIntoView({block:'nearest', behavior:'smooth'});
  };

  form.addEventListener('submit', async event => {
    event.preventDefault();
    if (!form.reportValidity()) return;
    if (submit) {
      submit.disabled = true;
      submit.textContent = '送信中…';
    }
    if (status) {
      status.hidden = false;
      status.className = 'inquiry-send-status';
      status.textContent = 'お問い合わせを送信しています。';
    }
    if (fallback) fallback.hidden = true;

    const abort = new AbortController();
    const timeout = setTimeout(() => abort.abort(), 12000);
    try {
      const response = await fetch('https://formsubmit.co/ajax/' + recipient, {
        method: 'POST',
        body: new FormData(form),
        headers: {'Accept':'application/json'},
        signal: abort.signal
      });
      if (!response.ok) throw new Error('HTTP ' + response.status);
      const result = await response.json();
      if (result.success !== true && result.success !== 'true') {
        throw new Error('Provider did not confirm submission');
      }
      window.location.assign(form.dataset.successUrl || 'thanks.html');
    } catch (error) {
      showFallback('送信サービスから受付完了を確認できませんでした。重複送信の可能性を避けるため、送信後のメールもご確認ください。');
    } finally {
      clearTimeout(timeout);
      if (submit && submit.disabled) {
        submit.disabled = false;
        submit.textContent = '入力内容を送信する →';
      }
    }
  });

  if (mailButton) mailButton.addEventListener('click', () => {
    const message = draft();
    const link = 'mailto:' + recipient + '?subject=' + encodeURIComponent(message.subject)
      + '&body=' + encodeURIComponent(message.body);
    window.location.href = link;
  });
  if (copyButton) copyButton.addEventListener('click', async () => {
    const message = draft();
    const content = '宛先：' + recipient + '\n件名：' + message.subject + '\n\n' + message.body;
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(content);
      } else {
        const field = document.createElement('textarea');
        field.value = content; field.style.position = 'fixed'; field.style.opacity = '0';
        document.body.appendChild(field); field.select();
        if (!document.execCommand('copy')) throw new Error('copy rejected');
        field.remove();
      }
      copyButton.textContent = 'コピーしました';
    } catch {
      if (status) {
        status.hidden = false;
        status.className = 'inquiry-send-status inquiry-send-error';
        status.textContent = '自動コピーできませんでした。メールアプリで送るをご利用ください。';
      }
    }
  });
})();
