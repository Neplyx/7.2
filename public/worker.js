function fibonacci(n) {
  if (n === 0) return 0;
  let previous = 0;
  let current = 1;

  for (let i = 1; i < n; i++) {
    const next = previous + current;
    previous = current;
    current = next;
    // Further Fibonacci numbers also exceed the range of Number.
    if (!Number.isFinite(current)) return current;
  }
  return current;
}

self.onmessage = (event) => {
  self.postMessage(fibonacci(event.data.data));
};
