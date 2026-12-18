(() => {
    const modal = document.getElementById('photo-share-modal');
    const closeButton = document.getElementById('photo-share-close');
    const status = document.getElementById('photo-share-status');
    const preview = document.getElementById('photo-share-preview');
    const spinner = document.getElementById('photo-share-spinner');
    const qrBox = document.getElementById('photo-share-qr');
    const expiry = document.getElementById('photo-share-expiry');
    let current = null;
    let generation = 0;

    function close() {
        generation++;
        modal.hidden = true;
        current = null;
    }

    function showError(error) {
        spinner.hidden = true;
        qrBox.hidden = true;
        status.textContent = error instanceof Error ? error.message : String(error);
        status.classList.add('error');
    }

    async function prepareQr() {
        if (!current) return;
        if (typeof QRCode !== 'function') {
            showError(new Error('No se pudo cargar el generador QR. La descarga local sigue disponible.'));
            return;
        }
        const requestGeneration = ++generation;
        status.classList.remove('error');
        status.textContent = 'Preparando tu fotografía de forma segura…';
        spinner.hidden = false;
        qrBox.hidden = true;
        qrBox.replaceChildren();
        expiry.textContent = '';
        try {
            const result = await PhotoShareClient.share(current);
            if (requestGeneration !== generation) return;
            new QRCode(qrBox, {
                text: result.url, width: 340, height: 340,
                colorDark: '#111111', colorLight: '#ffffff', correctLevel: QRCode.CorrectLevel.M
            });
            spinner.hidden = true;
            qrBox.hidden = false;
            status.textContent = 'Escanea este código con la cámara de tu celular';
            expiry.textContent = `Enlace disponible hasta el ${new Date(result.expiresAt).toLocaleString('es-CL', { dateStyle: 'medium', timeStyle: 'short' })}.`;
        } catch (error) {
            if (requestGeneration === generation) showError(error);
        }
    }

    function open(button) {
        const frame = button.closest('.final-photo-frame');
        const card = button.closest('.gallery-card-row figure');
        const image = frame?.querySelector('img') || button.closest('.gallery-photo-tile')?.querySelector('img');
        if (!image?.src?.startsWith('data:image/')) return;
        current = {
            image: image.src,
            score: Number(card?.dataset.score || document.getElementById('final-score').textContent) || 0,
            award: card ? (card.dataset.award || '') : (document.getElementById('result-award').textContent || '')
        };
        generation++;
        modal.hidden = false;
        preview.src = image.src;
        preview.hidden = false;
        qrBox.hidden = true;
        qrBox.replaceChildren();
        spinner.hidden = true;
        expiry.textContent = '';
        status.classList.remove('error');
        closeButton.focus();
        if (!PhotoShareClient.configured()) {
            status.textContent = 'La transferencia al celular estará disponible cuando se conecte el almacenamiento privado. Puedes descargar la foto aquí mismo.';
            return;
        }
        void prepareQr();
    }

    document.addEventListener('click', event => {
        const button = event.target.closest('.photo-share-button');
        if (button) open(button);
    });
    closeButton.addEventListener('click', close);
    modal.addEventListener('click', event => { if (event.target === modal) close(); });
    document.addEventListener('keydown', event => { if (event.key === 'Escape' && !modal.hidden) close(); });
})();
