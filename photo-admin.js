(() => {
    const status = document.getElementById('admin-status');
    const login = document.getElementById('admin-login');
    const controls = document.getElementById('admin-controls');
    const form = document.getElementById('admin-settings');
    const list = document.getElementById('admin-photos');

    function message(text) { status.textContent = text; }

    async function refresh() {
        try {
            const [data, health] = await Promise.all([PhotoShareClient.stats(), PhotoShareClient.health()]);
            login.hidden = true;
            controls.hidden = false;
            document.getElementById('admin-count').textContent = String(data.usage.count);
            document.getElementById('admin-space').textContent = `${(Number(data.usage.bytes) / 1048576).toFixed(2)} MB`;
            document.getElementById('admin-connection').textContent = health.ok ? 'CONECTADO' : 'REVISAR';
            form.elements.enabled.checked = data.settings.qr_enabled;
            form.elements.hours.value = data.settings.retention_hours;
            form.elements.quality.value = data.settings.jpeg_quality;
            list.replaceChildren();
            for (const photo of data.photos) {
                const row = document.createElement('div');
                row.className = 'admin-photo-row';
                const info = document.createElement('span');
                info.textContent = `${photo.score} pts · ${new Date(photo.created_at).toLocaleString('es-CL')} · vence ${new Date(photo.expires_at).toLocaleString('es-CL')} · ${(photo.byte_size / 1024).toFixed(0)} KB`;
                const remove = document.createElement('button');
                remove.type = 'button';
                remove.textContent = 'ELIMINAR';
                remove.addEventListener('click', async () => {
                    if (!confirm('¿Eliminar esta fotografía compartida? El enlace dejará de funcionar.')) return;
                    try { await PhotoShareClient.remove(photo.id); message('Fotografía eliminada.'); await refresh(); }
                    catch (error) { message(error.message); }
                });
                row.append(info, remove);
                list.append(row);
            }
            if (!data.photos.length) list.textContent = 'No hay fotografías compartidas.';
            message('Servicio listo. Las fotos solo se comparten al solicitar un QR.');
        } catch (error) {
            controls.hidden = true;
            login.hidden = false;
            message(error.message);
        }
    }

    login.addEventListener('submit', async event => {
        event.preventDefault();
        message('Comprobando acceso…');
        try {
            await PhotoShareClient.login(login.elements.email.value, login.elements.password.value);
            login.reset();
            await refresh();
        } catch (error) { message(error.message); }
    });
    form.addEventListener('submit', async event => {
        event.preventDefault();
        try {
            await PhotoShareClient.saveSettings({
                qrEnabled: form.elements.enabled.checked,
                retentionHours: Number(form.elements.hours.value),
                jpegQuality: Number(form.elements.quality.value)
            });
            message('Configuración guardada.');
            await refresh();
        } catch (error) { message(error.message); }
    });
    document.getElementById('admin-refresh').addEventListener('click', refresh);
    document.getElementById('admin-logout').addEventListener('click', () => {
        PhotoShareClient.logout();
        controls.hidden = true;
        login.hidden = false;
        message('Sesión cerrada.');
    });
    if (!PhotoShareClient.configured()) message('El proyecto de Supabase aún no está conectado. Consulta la guía de configuración del repositorio.');
    else if (PhotoShareClient.signedIn()) void refresh();
    else message('Inicia sesión con la cuenta de operador autorizada.');
})();
