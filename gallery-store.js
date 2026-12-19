// Local-only souvenir gallery. No network requests or server storage.
const GalleryStore = (() => {
    const databaseName = 'motionplay-gallery';
    const limit = 40;
    const retentionMs = 4 * 60 * 60 * 1000;
    const scoreOrder = (a, b) => (Number(b.score) || 0) - (Number(a.score) || 0) || b.id - a.id;
    function photosFor(entry) {
        const images = typeof entry.images === 'object' && entry.images ? entry.images : { spontaneous: entry.image };
        return [
            { kind: 'spontaneous', label: 'Durante el juego', image: images.spontaneous, framed: !!entry.framed },
            { kind: 'posed', label: 'Foto final', image: images.posed, framed: !!entry.framed }
        ].filter(photo => typeof photo.image === 'string' && (photo.image.startsWith('data:image/') || (entry.remote && photo.image.startsWith('https://'))));
    }
    function arrange(photos, offset = 0, rotatingSlots = 3) {
        const leaders = [...photos].sort(scoreOrder).slice(0, 3);
        const leaderIds = new Set(leaders.map(photo => photo.id));
        const others = photos.filter(photo => !leaderIds.has(photo.id)).sort((a, b) => b.id - a.id);
        const rotating = Array.from({ length: Math.min(rotatingSlots, others.length) }, (_, index) => others[(offset + index) % others.length]);
        return { leaders, others, rotating };
    }
    function retained(photos, maximum = limit, now = Date.now()) {
        const { leaders, others } = arrange(photos);
        const pinned = leaders.slice(0, maximum);
        return [...pinned, ...others.filter(photo => !photo.created || now - photo.created < retentionMs).slice(0, maximum - pinned.length)];
    }
    function open() {
        return new Promise((resolve, reject) => {
            if (!window.indexedDB) return reject(new Error('IndexedDB no disponible'));
            const request = indexedDB.open(databaseName, 1);
            request.onupgradeneeded = () => request.result.createObjectStore('photos', { keyPath: 'id', autoIncrement: true });
            request.onsuccess = () => resolve(request.result);
            request.onerror = () => reject(request.error);
        });
    }
    async function list() {
        const db = await open();
        return new Promise((resolve, reject) => {
            const tx = db.transaction('photos', 'readwrite');
            const store = tx.objectStore('photos');
            const request = store.getAll();
            request.onsuccess = () => {
                const photos = request.result;
                const keep = new Set(retained(photos).map(photo => photo.id));
                photos.filter(photo => !keep.has(photo.id)).forEach(photo => store.delete(photo.id));
                resolve(photos.filter(photo => keep.has(photo.id)).sort((a, b) => b.id - a.id));
            };
            request.onerror = () => reject(request.error);
            tx.oncomplete = () => db.close();
        });
    }
    async function add(images, score, award = '', framed = false) {
        const entry = { images: typeof images === 'string' ? { spontaneous: images } : images, score, award, framed, created: Date.now() };
        if (!photosFor(entry).length) return;
        const db = await open();
        await new Promise((resolve, reject) => {
            const tx = db.transaction('photos', 'readwrite');
            tx.objectStore('photos').add(entry);
            tx.oncomplete = resolve;
            tx.onerror = () => reject(tx.error);
        });
        db.close();
        const photos = await list();
        if (photos.length <= limit) return;
        const keep = new Set(retained(photos).map(photo => photo.id));
        const cleanupDb = await open();
        await new Promise((resolve, reject) => {
            const tx = cleanupDb.transaction('photos', 'readwrite');
            const store = tx.objectStore('photos');
            photos.filter(photo => !keep.has(photo.id)).forEach(photo => store.delete(photo.id));
            tx.oncomplete = resolve;
            tx.onerror = () => reject(tx.error);
        });
        cleanupDb.close();
    }
    async function clear() {
        const db = await open();
        await new Promise((resolve, reject) => {
            const tx = db.transaction('photos', 'readwrite');
            tx.objectStore('photos').clear();
            tx.oncomplete = resolve;
            tx.onerror = () => reject(tx.error);
        });
        db.close();
    }
    return { add, list, clear, arrange, retained, photosFor, limit, retentionMs };
})();
if (typeof module !== 'undefined') module.exports = GalleryStore;
