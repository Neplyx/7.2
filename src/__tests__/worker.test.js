function askWorker(value) {
  return new Promise((resolve, reject) => {
    let worker;
    const timer = setTimeout(() => {
      worker?.terminate();
      reject(
        new Error(
          `public/worker.js did not post a numeric result for ${value}`,
        ),
      );
    }, 3000);

    try {
      worker = new Worker('/worker.js');
    } catch (error) {
      clearTimeout(timer);
      reject(error);
      return;
    }

    worker.onmessage = (event) => {
      clearTimeout(timer);
      resolve(event.data);
    };
    worker.onerror = (error) => {
      clearTimeout(timer);
      reject(error instanceof Error ? error : new Error(String(error)));
    };
    worker.postMessage({ data: value });
  });
}

describe('public/worker.js', () => {
  const cases = [
    [0, 0],
    [1, 1],
    [2, 1],
    [6, 8],
    [10, 55],
  ];

  test.each(cases)('F(%i) is %i', async (input, expected) => {
    const result = await askWorker(input);

    expect(typeof result).toBe('number');
    expect(result).toBe(expected);
  });
});
