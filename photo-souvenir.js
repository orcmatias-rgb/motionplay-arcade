// Compose the souvenir once in the browser. The same JPEG is shown, downloaded and sent by QR.
const PhotoSouvenir = (() => {
    const frame = new Image();
    frame.src = 'christmas-photo-frame.png';
    const frameReady = frame.decode().then(() => true).catch(() => false);
    const cache = new Map();

    async function decorate(source) {
        if (!source?.startsWith('data:image/')) return null;
        if (cache.has(source)) return cache.get(source);
        const work = (async () => {
            if (!await frameReady) return source;
            try {
                const photo = new Image();
                photo.src = source;
                await photo.decode();
                const canvas = document.createElement('canvas');
                canvas.width = 1600;
                canvas.height = 900;
                const ctx = canvas.getContext('2d');
                ctx.fillStyle = '#123d40';
                ctx.fillRect(0, 0, canvas.width, canvas.height);
                const opening = { x: 132, y: 155, width: 1336, height: 615 };
                const targetRatio = opening.width / opening.height;
                const sourceRatio = photo.width / photo.height;
                let sx = 0, sy = 0, sw = photo.width, sh = photo.height;
                if (sourceRatio > targetRatio) {
                    sw = photo.height * targetRatio;
                    sx = (photo.width - sw) / 2;
                } else {
                    sh = photo.width / targetRatio;
                    sy = (photo.height - sh) * .35;
                }
                ctx.drawImage(photo, sx, sy, sw, sh, opening.x, opening.y, opening.width, opening.height);
                ctx.drawImage(frame, 0, 0, canvas.width, canvas.height);
                return canvas.toDataURL('image/jpeg', .86);
            } catch (error) {
                console.warn('No se pudo crear el marco navideño', error);
                return source;
            }
        })();
        cache.set(source, work);
        if (cache.size > 16) cache.delete(cache.keys().next().value);
        return work;
    }

    return { decorate, ready: () => frameReady };
})();
