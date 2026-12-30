import React from 'react';
import { StyleSheet, TextInput } from 'react-native';
import { act, create, type ReactTestRenderer } from 'react-test-renderer';

import { Button, Icon, ProgressBar, ScoreBadge, Segmented, TextButton, TextField } from '../ui';

let tree: ReactTestRenderer;
// Assíncrono: a fonte dos ícones termina de carregar depois da primeira renderização.
const render = (element: React.ReactElement) =>
  act(async () => {
    tree = create(element);
  });
const withRole = (role: string) =>
  tree.root.findAll((n) => n.props.accessibilityRole === role && Boolean(n.props.onPress), {
    deep: false,
  });

afterEach(() => act(() => tree.unmount()));

describe('nome lido pelo leitor de tela', () => {
  it('o botão se chama pelo título, com ícone ou carregando', async () => {
    await render(<Button title="Enviar" icon="send" loading onPress={() => {}} />);
    const [button] = withRole('button');
    expect(button.props.accessibilityLabel).toBe('Enviar');
    expect(button.props['aria-busy']).toBe(true);
    expect(button.props['aria-disabled']).toBe(true);
  });

  it('o ícone fica fora da leitura', async () => {
    await render(<Icon name="play" />);
    const hidden = tree.root.findAll((n) => n.props['aria-hidden'] === true);
    expect(hidden[0].props.importantForAccessibility).toBe('no-hide-descendants');
    expect(hidden[0].props.accessibilityElementsHidden).toBe(true);
  });

  it('o campo usa o rótulo visível como nome', async () => {
    await render(<TextField label="Seu nome" />);
    expect(tree.root.findByType(TextInput).props.accessibilityLabel).toBe('Seu nome');
  });

  it('a nota e o progresso podem receber o foco', async () => {
    await render(
      <>
        <ScoreBadge score={7} />
        <ProgressBar progress={0.4} />
      </>,
    );
    const focusable = (label: string) =>
      tree.root.findAll((n) => n.props?.accessible && n.props.accessibilityLabel === label);
    expect(focusable('Nota 7.0').length).toBeGreaterThan(0);
    expect(focusable('Progresso da sessão')[0].props['aria-valuenow']).toBe(40);
  });
});

it('as opções dizem qual está marcada, também na web', async () => {
  await render(
    <Segmented
      value="a"
      options={[
        { value: 'a', label: 'A' },
        { value: 'b', label: 'B' },
      ]}
      onChange={() => {}}
    />,
  );
  expect(withRole('radio').map((r) => r.props['aria-checked'])).toEqual([true, false]);
});

it('o botão de texto tem área de toque de 44 pontos', async () => {
  await render(<TextButton title="Limpar" label="Limpar descrição da vaga" onPress={() => {}} />);
  const [button] = withRole('button');
  const style = StyleSheet.flatten(button.props.style);
  expect(style.minHeight).toBeGreaterThanOrEqual(44);
  expect(style.minWidth).toBeGreaterThanOrEqual(44);
  expect(button.props.accessibilityLabel).toBe('Limpar descrição da vaga');
});

it('passar onBlur não impede o campo de perder o destaque de foco', async () => {
  const onBlur = jest.fn();
  await render(<TextField label="Seu nome" onBlur={onBlur} />);
  const border = () =>
    StyleSheet.flatten(tree.root.findByType(TextInput).props.style).borderColor as string;
  const idle = border();
  act(() => tree.root.findByType(TextInput).props.onFocus({}));
  expect(border()).not.toBe(idle);
  act(() => tree.root.findByType(TextInput).props.onBlur({}));
  expect(border()).toBe(idle);
  expect(onBlur).toHaveBeenCalledTimes(1);
});
