// Local-only souvenir gallery. No network requests or server storage.
const GalleryStore = (() => {
    const databaseName = 'motionplay-gallery';
    const limit = 40;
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
            const tx = db.transaction('photos', 'readonly');
            const request = tx.objectStore('photos').getAll();
            request.onsuccess = () => resolve(request.result.sort((a, b) => b.id - a.id));
            request.onerror = () => reject(request.error);
            tx.oncomplete = () => db.close();
        });
    }
    async function add(image, score) {
        const db = await open();
        await new Promise((resolve, reject) => {
            const tx = db.transaction('photos', 'readwrite');
            tx.objectStore('photos').add({ image, score, created: Date.now() });
            tx.oncomplete = resolve;
            tx.onerror = () => reject(tx.error);
        });
        db.close();
        const photos = await list();
        if (photos.length <= limit) return;
        const cleanupDb = await open();
        await new Promise((resolve, reject) => {
            const tx = cleanupDb.transaction('photos', 'readwrite');
            const store = tx.objectStore('photos');
            photos.slice(limit).forEach(photo => store.delete(photo.id));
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
    return { add, list, clear, limit };
})();
