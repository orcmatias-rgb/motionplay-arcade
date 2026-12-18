(() => {
    const status = document.getElementById('mobile-status');
    const photo = document.getElementById('mobile-photo');
    const score = document.getElementById('mobile-score');
    const award = document.getElementById('mobile-award');
    const details = document.getElementById('mobile-details');
    const download = document.getElementById('mobile-download');
    const share = document.getElementById('mobile-share');
    const expiry = document.getElementById('mobile-expiry');
    let imageUrl = '';
    let photoBlob = null;
    let shareToken = '';

    async function getBlob() {
        if (photoBlob) return photoBlob;
        let response = await fetch(imageUrl, { cache: 'no-store', referrerPolicy: 'no-referrer' });
        if ((response.status === 400 || response.status === 403) && shareToken) {
            const refreshed = await PhotoShareClient.resolve(shareToken);
            imageUrl = refreshed.imageUrl;
            response = await fetch(imageUrl, { cache: 'no-store', referrerPolicy: 'no-referrer' });
        }
        if (!response.ok) throw new Error('No se pudo descargar la imagen.');
        photoBlob = await response.blob();
        return photoBlob;
    }

    async function downloadPhoto() {
        try {
            const blob = await getBlob();
            const url = URL.createObjectURL(blob);
            const link = document.createElement('a');
            link.href = url;
            link.download = 'motionplay-recuerdo-navideno.jpg';
            document.body.appendChild(link);
            link.click();
            link.remove();
            setTimeout(() => URL.revokeObjectURL(url), 60000);
            status.textContent = '¡Tu foto está lista! Si tu iPhone la abrió, mantén pulsada la imagen para guardarla.';
        } catch (error) {
            status.textContent = 'No se pudo descargar directamente. Se abrirá la imagen para que puedas guardarla.';
            window.location.href = imageUrl;
        }
    }

    async function sharePhoto() {
        try {
            const blob = await getBlob();
            const file = new File([blob], 'motionplay-recuerdo-navideno.jpg', { type: blob.type || 'image/jpeg' });
            if (!navigator.canShare?.({ files: [file] })) return downloadPhoto();
            await navigator.share({ files: [file], title: 'Mi recuerdo navideño · MotionPlay Arcade' });
        } catch (error) {
            if (error.name !== 'AbortError') status.textContent = 'No se pudo compartir. Puedes descargar la foto aquí mismo.';
        }
    }

    async function load() {
        const token = new URLSearchParams(location.hash.slice(1)).get('token');
        // The fragment never goes to GitHub Pages in the HTTP request or Referer header.
        history.replaceState(null, '', location.pathname);
        if (!token || !PhotoShareClient.configured()) {
            status.textContent = 'Este recuerdo no está disponible o el enlace no es válido.';
            return;
        }
        shareToken = token;
        try {
            const result = await PhotoShareClient.resolve(token);
            imageUrl = result.imageUrl;
            photo.onload = () => {
                status.textContent = '¡Tu recuerdo está listo!';
                photo.hidden = false;
            };
            photo.onerror = () => { status.textContent = 'No se pudo mostrar la foto. Intenta nuevamente más tarde.'; };
            photo.src = imageUrl;
            score.textContent = `${result.score} PUNTOS`;
            award.textContent = result.award || '';
            details.hidden = false;
            download.hidden = false;
            share.hidden = !navigator.share;
            expiry.textContent = `Disponible hasta el ${new Date(result.expiresAt).toLocaleString('es-CL', { dateStyle: 'medium', timeStyle: 'short' })}.`;
        } catch (error) {
            status.textContent = error.status === 404
                ? 'Este recuerdo ya venció o fue retirado. Gracias por jugar con nosotros.'
                : 'No pudimos conectar en este momento. Revisa tu conexión e intenta abrir el QR otra vez.';
        }
    }

    download.addEventListener('click', downloadPhoto);
    share.addEventListener('click', sharePhoto);
    void load();
})();
