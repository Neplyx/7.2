## Web Workers

The page has a number input (`placeholder="Insert a number"`) and a **Calculate** button.

When the user enters a non-negative integer and presses Calculate:

1. The element with `data-testid="result"` shows **Calculating...**
2. A web worker computes the Fibonacci number.
3. When the worker replies, that element shows **Result: N** (for example `Result: 55`).

Pressing Calculate again while a calculation is still running stops that calculation and starts a new one. The result of an older calculation must not replace a newer one.

### Fibonacci

- F(0) = 0
- F(1) = 1
- F(n) = F(n - 1) + F(n - 2) for n > 1

| Input | Result text |
| --- | --- |
| 0 | `Result: 0` |
| 1 | `Result: 1` |
| 6 | `Result: 8` |
| 10 | `Result: 55` |

### Worker

Write the worker in `public/worker.js`. Start it from the page with:

```js
new Worker('/worker.js')
```

This is a classic worker script: do not use `import` / `export`.

The page sends the input as an object. The worker reads the number from `event.data.data`, computes F(number), and posts the result back. The posted result must be a number, not a string.

```js
// page
worker.postMessage({ data: 10 });

// public/worker.js
self.onmessage = (event) => {
  const value = event.data.data;
  self.postMessage(fibonacci(value)); // posts the number 55
};
```

`npm test` loads `public/worker.js` and runs it. The same file is what the browser runs.
