import { existsSync, readFileSync } from 'fs';
import { resolve } from 'path';
import '@testing-library/jest-dom';

// Stand-in for the browser Worker. It executes public/worker.js.
// Replies are asynchronous. Inputs >= 10 stay in flight longer than smaller
// ones, so a test can check that an older calculation does not overwrite a newer one.
const FAST_DELAY = 200;
const SLOW_DELAY = 800;
const SLOW_INPUT = 10;
const workerFile = resolve(process.cwd(), 'public', 'worker.js');

const activeWorkers = new Set();
globalThis.__createdWorkerUrls = [];
globalThis.__workerDelays = { fast: FAST_DELAY, slow: SLOW_DELAY };

function replyDelay(value) {
  return value >= SLOW_INPUT ? SLOW_DELAY : FAST_DELAY;
}

function inputValue(data) {
  if (data && typeof data === 'object' && 'data' in data) {
    return Number(data.data);
  }
  return Number(data);
}

class Worker {
  constructor(url) {
    this.url = String(url);
    this.onmessage = null;
    this.onerror = null;
    this._terminated = false;
    this._timer = null;
    this._listeners = new Map();

    globalThis.__createdWorkerUrls.push(this.url);
    activeWorkers.add(this);

    if (!existsSync(workerFile)) {
      throw new Error(
        'public/worker.js is missing. Create that file and compute Fibonacci there.',
      );
    }

    const scope = {
      onmessage: null,
      onerror: null,
      _listeners: new Map(),
      postMessage: (data) => {
        if (this._terminated) {
          return;
        }
        this._emit({ data });
      },
      addEventListener: (type, handler) => {
        const list = scope._listeners.get(type) ?? [];
        list.push(handler);
        scope._listeners.set(type, list);
      },
      removeEventListener: (type, handler) => {
        const list = scope._listeners.get(type) ?? [];
        scope._listeners.set(
          type,
          list.filter((item) => item !== handler),
        );
      },
    };
    scope.self = scope;

    const code = readFileSync(workerFile, 'utf8');
    const run = new Function('self', `with (self) {\n${code}\n}`);
    run(scope);

    const handlesMessages =
      typeof scope.onmessage === 'function' ||
      (scope._listeners.get('message') ?? []).length > 0;
    if (!handlesMessages) {
      throw new Error(
        'public/worker.js must receive the message and post the Fibonacci number back.',
      );
    }

    this._scope = scope;
  }

  postMessage(data) {
    if (this._terminated) {
      return;
    }

    clearTimeout(this._timer);
    this._timer = setTimeout(() => {
      if (this._terminated) {
        return;
      }
      try {
        this._deliverToWorker({ data });
      } catch (error) {
        if (typeof this.onerror === 'function') {
          this.onerror(error);
        }
      }
    }, replyDelay(inputValue(data)));
  }

  terminate() {
    this._terminated = true;
    clearTimeout(this._timer);
    activeWorkers.delete(this);
  }

  addEventListener(type, handler) {
    const list = this._listeners.get(type) ?? [];
    list.push(handler);
    this._listeners.set(type, list);
  }

  removeEventListener(type, handler) {
    const list = this._listeners.get(type) ?? [];
    this._listeners.set(
      type,
      list.filter((item) => item !== handler),
    );
  }

  _emit(event) {
    if (this._terminated) {
      return;
    }
    if (typeof this.onmessage === 'function') {
      this.onmessage.call(this, event);
    }
    for (const handler of this._listeners.get('message') ?? []) {
      handler.call(this, event);
    }
  }

  _deliverToWorker(event) {
    const scope = this._scope;
    if (typeof scope.onmessage === 'function') {
      scope.onmessage.call(scope, event);
    }
    for (const handler of scope._listeners.get('message') ?? []) {
      handler.call(scope, event);
    }
  }
}

beforeEach(() => {
  globalThis.__createdWorkerUrls.length = 0;
});

afterEach(() => {
  for (const worker of activeWorkers) {
    worker.terminate();
  }
  activeWorkers.clear();
});

window.Worker = Worker;
