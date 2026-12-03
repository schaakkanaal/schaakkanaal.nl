export default class Stockfish {
    constructor(onLine, onError) {
        this.waiters = [];
        this.onLine = onLine;
        this.onError = onError;
        // Stockfish.js reads its WASM location from the worker URL hash.
        // Pass the existing single-threaded WASM asset explicitly; changing the
        // internal Emscripten filename alone is overridden by its worker bootstrap.
        const workerUrl = new URL('../stockfish-18-lite-single/stockfish-18-lite-single.js', import.meta.url);
        const wasmUrl = new URL('../stockfish-18-lite-single/stockfish-18-lite-single.wasm', import.meta.url);
        workerUrl.hash = encodeURIComponent(wasmUrl.href);
        this.worker = new Worker(workerUrl);
        this.ready = new Promise((resolve, reject) => {
            this.resolveReady = resolve;
            this.rejectReady = reject;
        });
        this.ready.catch(() => {});
        this.loadTimeout = setTimeout(() => this.fail(new Error('Stockfish 18 initialization timed out')), 30000);

        this.worker.onmessage = event => {
            if(this.failed || typeof event.data !== 'string') return;

            for(const text of event.data.split(/\r?\n/)) {
                const line = text.trim();
                if(line === 'uciok') {
                    // This build is deliberately single-threaded and always full-strength.
                    this.send('setoption name Threads value 1');
                    this.send('setoption name Skill Level value 20');
                    this.send('setoption name UCI_LimitStrength value false');
                    this.synchronize().then(() => {
                        clearTimeout(this.loadTimeout);
                        this.resolveReady();
                    }).catch(error => this.fail(error));
                } else if(line === 'readyok') {
                    const waiter = this.waiters.shift();
                    if(waiter) {
                        clearTimeout(waiter.timeout);
                        waiter.resolve();
                    }
                } else {
                    this.onLine(line);
                }
            }
        };
        this.worker.onerror = event => {
            const details = [
                event.message || 'Geen fouttekst van de Stockfish-worker',
                event.filename ? `bestand: ${event.filename}` : '',
                event.lineno ? `regel: ${event.lineno}` : '',
                event.error?.message || '',
                `worker: ${workerUrl.href}`,
                `WASM: ${wasmUrl.href}`
            ].filter(Boolean).join(' | ');
            this.fail(new Error(`Stockfish 18 workerfout: ${details}`));
        };
        this.worker.onmessageerror = () => this.fail(new Error(
            `Stockfish 18 worker kon een bericht niet verwerken. Worker: ${workerUrl.href}`
        ));
        this.send('uci');
    }

    send(command) {
        this.worker.postMessage(command);
    }

    synchronize() {
        if(this.failed) return Promise.reject(new Error('Stockfish is not available'));
        return new Promise((resolve, reject) => {
            const waiter = { resolve, reject };
            waiter.timeout = setTimeout(() => this.fail(new Error('Stockfish readiness timed out')), 30000);
            this.waiters.push(waiter);
            this.send('isready');
        });
    }

    fail(error) {
        if(this.failed) return;
        this.failed = true;
        clearTimeout(this.loadTimeout);
        this.rejectReady(error);
        for(const waiter of this.waiters.splice(0)) {
            clearTimeout(waiter.timeout);
            waiter.reject(error);
        }
        this.worker.terminate();
        this.onError(error);
    }

    dispose() {
        this.failed = true;
        this.rejectReady(new Error('Fusion closed'));
        clearTimeout(this.loadTimeout);
        this.worker.terminate();
        for(const waiter of this.waiters.splice(0)) {
            clearTimeout(waiter.timeout);
            waiter.reject(new Error('Fusion closed'));
        }
    }
}