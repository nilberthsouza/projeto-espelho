import test from 'node:test';
import assert from 'node:assert/strict';
import { createStorage, emptyState, STORAGE_KEY } from '../assets/js/storage-manager.js';

function fake() {
  const data = new Map();
  return {
    data,
    getItem: (k) => data.get(k) ?? null,
    setItem: (k, v) => data.set(k, v),
    removeItem: (k) => data.delete(k)
  };
}

test('só grava com opção do usuário e apaga ao desligar', () => {
  const backend = fake();
  const storage = createStorage(backend);
  storage.save({ ...emptyState(), answers: { a: 1 } });
  assert.equal(backend.data.size, 0);
  storage.save({ ...emptyState(), save: true, answers: { a: 1 } });
  assert.deepEqual(storage.load().answers, { a: 1 });
  storage.save(emptyState());
  assert.equal(backend.data.size, 0);
});

test('dados corrompidos ou de outra versão viram estado vazio', () => {
  const backend = fake();
  backend.data.set(STORAGE_KEY, '{quebrado');
  assert.deepEqual(createStorage(backend).load(), emptyState());
  backend.data.set(STORAGE_KEY, '{"version":99}');
  assert.deepEqual(createStorage(backend).load(), emptyState());
});

test('armazenamento bloqueado não derruba o app', () => {
  const broken = () => { throw new Error('bloqueado'); };
  const storage = createStorage({ getItem: broken, setItem: broken, removeItem: broken });
  assert.deepEqual(storage.load(), emptyState());
  assert.equal(storage.clear(), false);
});
