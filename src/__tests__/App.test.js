import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import App from '../App';

describe('App', () => {
  function setup(jsx) {
    return {
      user: userEvent.setup({ delay: null }),
      ...render(jsx),
    };
  }

  const cases = [
    ['0', 'Result: 0'],
    ['1', 'Result: 1'],
    ['2', 'Result: 1'],
    ['6', 'Result: 8'],
    ['10', 'Result: 55'],
  ];

  test.each(cases)(
    'input %s shows Calculating... and then %s from the worker',
    async (given, expected) => {
      const { user } = setup(<App />);
      const button = screen.getByRole('button', { name: 'Calculate' });
      const input = screen.getByPlaceholderText('Insert a number');
      const divResult = screen.getByTestId('result');

      await user.type(input, given);
      await user.click(button);

      expect(divResult).toHaveTextContent('Calculating...');
      expect(
        globalThis.__createdWorkerUrls.some((url) =>
          String(url).includes('worker.js'),
        ),
      ).toBe(true);

      expect(
        await screen.findByText(expected, {}, { timeout: 3000 }),
      ).toBeInTheDocument();
    },
  );

  test('a newer calculation wins over an in-flight one', async () => {
    const { user } = setup(<App />);
    const button = screen.getByRole('button', { name: 'Calculate' });
    const input = screen.getByPlaceholderText('Insert a number');
    const divResult = screen.getByTestId('result');

    await user.type(input, '10');
    await user.click(button);
    expect(divResult).toHaveTextContent('Calculating...');

    await user.clear(input);
    await user.type(input, '6');
    await user.click(button);

    expect(await screen.findByText('Result: 8')).toBeInTheDocument();

    const { fast, slow } = globalThis.__workerDelays;
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, slow - fast + 400));
    });

    expect(divResult.textContent).toBe('Result: 8');
  });
});
