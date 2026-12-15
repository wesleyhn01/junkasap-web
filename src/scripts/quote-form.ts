// Browser code for the quote and partner forms.
// Validates fields, shrinks photos before upload, and sends everything to the Apps Script endpoint.

type Messages = {
  errors: Record<string, string>;
  photosSelected: string;
  photoRemove: string;
  photosTooMany: string;
  photosTooBig: string;
  sending: string;
};

const MAX_PHOTOS = 6;
const MAX_BYTES = 10 * 1024 * 1024; // per photo, before resizing
const MAX_SIDE = 1600; // longest side after resizing, in pixels

const fill = (text: string, vars: Record<string, string | number>) =>
  text.replace(/\{(\w+)\}/g, (m, k) => (k in vars ? String(vars[k]) : m));

declare global {
  interface Window {
    track?: (name: string, props?: Record<string, string>) => void;
  }
}

export function initQuoteForms() {
  document.querySelectorAll<HTMLElement>('[data-form-root]').forEach(setup);
}

function setup(root: HTMLElement) {
  const form = root.querySelector('form')!;
  const msgs: Messages = JSON.parse(form.dataset.messages ?? '{}');
  const formType = form.dataset.type ?? 'quote';
  const endpoint = form.dataset.endpoint ?? '';
  const summary = root.querySelector<HTMLElement>('[data-summary]')!;
  const success = root.querySelector<HTMLElement>('[data-success]')!;
  const failure = root.querySelector<HTMLElement>('[data-error]')!;
  const submit = root.querySelector<HTMLButtonElement>('[data-submit]')!;
  const submitLabel = submit.textContent ?? '';
  const startedAt = Date.now();
  let tried = false;

  // ---------- Photos ----------
  let photos: File[] = [];
  const input = root.querySelector<HTMLInputElement>('[data-photos-input]');
  const list = root.querySelector<HTMLElement>('[data-photos-list]');
  const status = root.querySelector<HTMLElement>('[data-photos-status]');
  const pickButton = root.querySelector<HTMLElement>('[data-photos-button]');
  let urls: string[] = [];

  const renderPhotos = (note = '') => {
    if (!list || !status || !input) return;
    urls.forEach((u) => URL.revokeObjectURL(u));
    urls = [];
    list.innerHTML = '';
    photos.forEach((file, i) => {
      const url = URL.createObjectURL(file);
      urls.push(url);
      const li = document.createElement('li');
      const img = document.createElement('img');
      img.src = url;
      img.alt = '';
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.setAttribute('aria-label', fill(msgs.photoRemove, { n: i + 1 }));
      btn.innerHTML = '<span aria-hidden="true">×</span>';
      btn.addEventListener('click', () => {
        photos.splice(i, 1);
        renderPhotos();
        pickButton?.focus();
      });
      li.append(img, btn);
      list.append(li);
    });
    const text = [photos.length ? fill(msgs.photosSelected, { count: photos.length }) : '', note].filter(Boolean).join(' ');
    status.textContent = text;
    status.classList.toggle('hidden', !text);
    const full = photos.length >= MAX_PHOTOS;
    input.disabled = full;
    pickButton?.classList.toggle('opacity-50', full);
  };

  input?.addEventListener('change', () => {
    const picked = Array.from(input.files ?? []);
    input.value = '';
    let note = '';
    let ok = picked.filter((f) => f.size <= MAX_BYTES);
    if (ok.length < picked.length) note = msgs.photosTooBig;
    const room = MAX_PHOTOS - photos.length;
    if (ok.length > room) {
      ok = ok.slice(0, room);
      note = msgs.photosTooMany;
    }
    photos = photos.concat(ok);
    renderPhotos(note);
  });

  // ---------- Validation ----------
  const value = (name: string) => ((form.elements.namedItem(name) as HTMLInputElement | null)?.value ?? '').trim();
  const contactMethod = () => (form.querySelector<HTMLInputElement>('input[name="contactMethod"]:checked')?.value ?? '');

  const rules: Record<string, (v: string, el: HTMLInputElement) => boolean> = {
    name: (v) => v.length >= 2,
    phone: (v) => {
      const d = v.replace(/\D/g, '');
      return d.length === 10 || (d.length === 11 && d.startsWith('1'));
    },
    email: (v, el) => {
      const needed = el.required || contactMethod() === 'email';
      if (!v) return !needed;
      return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);
    },
    zip: (v) => /^\d{5}$/.test(v),
    items: (v) => v.length >= 3,
    message: (v) => v.length >= 3,
  };

  const fields = Array.from(form.querySelectorAll<HTMLInputElement>('input[data-rule], textarea[data-rule]'));

  const check = (el: HTMLInputElement) => {
    const rule = el.dataset.rule!;
    const ok = rules[rule] ? rules[rule](el.value.trim(), el) : true;
    const errId = `${el.id}-error`;
    let err = document.getElementById(errId);
    const describedBy = (el.getAttribute('aria-describedby') ?? '').split(' ').filter((x) => x && x !== errId);
    if (ok) {
      err?.remove();
      el.removeAttribute('aria-invalid');
      el.setAttribute('aria-describedby', describedBy.join(' '));
    } else {
      if (!err) {
        err = document.createElement('p');
        err.id = errId;
        err.className = 'field-error';
        el.insertAdjacentElement('afterend', err);
      }
      err.textContent = msgs.errors[rule] ?? '';
      el.setAttribute('aria-invalid', 'true');
      el.setAttribute('aria-describedby', [...describedBy, errId].join(' '));
    }
    return ok;
  };

  fields.forEach((el) => {
    el.addEventListener('blur', () => tried && check(el));
    el.addEventListener('input', () => {
      if (el.dataset.rule === 'zip') el.value = el.value.replace(/\D/g, '').slice(0, 5);
      if (tried && el.getAttribute('aria-invalid')) check(el);
    });
  });
  form.querySelectorAll('input[name="contactMethod"]').forEach((r) =>
    r.addEventListener('change', () => {
      const email = form.querySelector<HTMLInputElement>('input[data-rule="email"]');
      if (tried && email) check(email);
    }),
  );

  // ---------- Photos to base64 (resized to save data on cell connections) ----------
  const toDataUrl = (blob: Blob) =>
    new Promise<string>((resolve, reject) => {
      const r = new FileReader();
      r.onload = () => resolve(String(r.result));
      r.onerror = reject;
      r.readAsDataURL(blob);
    });

  const shrink = async (file: File) => {
    try {
      const bmp = await createImageBitmap(file);
      const scale = Math.min(1, MAX_SIDE / Math.max(bmp.width, bmp.height));
      const canvas = document.createElement('canvas');
      canvas.width = Math.round(bmp.width * scale);
      canvas.height = Math.round(bmp.height * scale);
      canvas.getContext('2d')!.drawImage(bmp, 0, 0, canvas.width, canvas.height);
      const blob = await new Promise<Blob | null>((res) => canvas.toBlob(res, 'image/jpeg', 0.8));
      if (!blob) throw new Error('resize failed');
      return { name: file.name.replace(/\.[^.]+$/, '') + '.jpg', type: 'image/jpeg', data: (await toDataUrl(blob)).split(',')[1] };
    } catch {
      // The browser couldn't read this format. Send the original file instead.
      return { name: file.name, type: file.type || 'application/octet-stream', data: (await toDataUrl(file)).split(',')[1] };
    }
  };

  // ---------- Submit ----------
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    tried = true;
    const bad = fields.filter((el) => !check(el));
    if (bad.length) {
      summary.classList.remove('hidden');
      bad[0].focus();
      return;
    }
    summary.classList.add('hidden');
    failure.classList.add('hidden');

    // Spam trap was filled in: pretend it worked and send nothing.
    if (value('website')) {
      form.hidden = true;
      success.classList.remove('hidden');
      return;
    }

    submit.disabled = true;
    submit.textContent = msgs.sending;

    try {
      if (!endpoint) throw new Error('PUBLIC_QUOTE_ENDPOINT is not set');
      const payload = {
        formType,
        lang: form.dataset.lang,
        page: location.pathname,
        name: value('name'),
        phone: value('phone'),
        email: value('email'),
        zip: value('zip'),
        items: value('items'),
        date: value('date'),
        company: value('company'),
        role: (form.querySelector<HTMLInputElement>('input[name="role"]:checked')?.value ?? ''),
        message: value('message'),
        contactMethod: contactMethod(),
        website: value('website'),
        startedAt,
        photos: await Promise.all(photos.map(shrink)),
      };
      // text/plain avoids a CORS preflight, which Apps Script can't answer.
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!data.ok) throw new Error(data.error ?? 'Request failed');

      window.track?.('quote_submit', { form_type: formType });
      form.hidden = true;
      success.classList.remove('hidden');
      success.focus();
    } catch (err) {
      console.error(err);
      failure.classList.remove('hidden');
      failure.focus();
      submit.disabled = false;
      submit.textContent = submitLabel;
    }
  });
}
