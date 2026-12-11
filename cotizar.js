(() => {
  const form = document.querySelector('#cotizar form');
  if (!form) return;
  const submit = form.querySelector('button');
  const widget = document.createElement('div');
  widget.className = 'wide';
  const status = document.createElement('p');
  status.className = 'wide';
  status.setAttribute('role', 'status');
  submit.before(widget, status);
  const endpoint = 'https://script.google.com/macros/s/AKfycbzqYFxd4aDLZIkQJpu0K6XMs7u5Rn0RvBg09MqewEWOJvM1xb00q9lY8TAq9bP9lV74_A/exec';
  let token = '', widgetId, busy = false;
  window.iniciarVerificacion = () => {
    widgetId = turnstile.render(widget, {
      sitekey: '0x4AAAAAAGrdZmTSG12GiuP-', action: 'cotizar',
      appearance: 'interaction-only', theme: 'dark', language: 'es',
      callback: value => {token = value; if (!busy) status.textContent = '';},
      'expired-callback': () => {token = '';},
      'error-callback': () => {token = ''; status.textContent = 'La verificación no está disponible. Puedes usar el enlace para enviar desde tu correo.';}
    });
  };
  const script = document.createElement('script');
  script.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?onload=iniciarVerificacion&render=explicit';
  script.async = true;
  document.head.append(script);
  form.addEventListener('submit', async event => {
    event.preventDefault();
    if (busy) return;
    if (!token) {status.textContent = 'Espera a que termine la verificación y vuelve a pulsar Enviar.'; return;}
    busy = true;
    submit.disabled = true;
    status.textContent = 'Enviando tu solicitud…';
    try {
      const p = {};
      for (const [key,value] of new FormData(form)) {
        if (value instanceof File && value.size) {
          if (value.size > 5000000) throw Error('archivo');
          const base64 = await new Promise((resolve,reject) => {
            const reader = new FileReader();
            reader.onload = () => resolve(reader.result.split(',')[1]);
            reader.onerror = reject;
            reader.readAsDataURL(value);
          });
          p.archivo = {nombre:value.name, base64};
        } else if (typeof value === 'string' && !key.startsWith('_') && key !== 'cf-turnstile-response') p[key] = value;
      }
      p.token = token;
      if (p.Ficha) p.Ficha = location.origin + location.pathname + location.hash;
      const response = await fetch(endpoint,{method:'POST',body:JSON.stringify(p),credentials:'omit'});
      if (!response.ok || (await response.json()).ok !== true) throw Error('envio');
      const msg = document.createElement('div');
      msg.setAttribute('role','status');
      msg.tabIndex = -1;
      msg.innerHTML = '<h2>¡Recibimos tu cotización!</h2><p></p><a class="link" href="index.html#galeria">Volver a la galería</a>';
      msg.querySelector('p').textContent = 'Tu referencia es ' + p.Referencia + '. Te responderemos por correo. En unos segundos volverás a la galería.';
      form.replaceWith(msg);
      msg.focus();
      setTimeout(() => location.assign('index.html#galeria'),8000);
    } catch (error) {
      status.textContent = 'No pudimos confirmar la recepción. Conservamos tus datos. Puedes reintentar o consultar por correo con tu referencia ' + form.elements.namedItem('Referencia').value + '.';
      busy = false;
      submit.disabled = false;
      token = '';
      if (widgetId !== undefined) turnstile.reset(widgetId);
    }
  });
})();