// Armazenamento local opcional. Nada sai do navegador.

export const STORAGE_KEY = 'espelho:v1';
export const THEME_KEY = 'espelho:tema';

export const emptyState = () => ({
  version: 1,
  save: false,
  consent: false,
  modules: ['identity', 'dreams', 'career', 'relationships'],
  level: 'short',
  answers: {},
  resolutions: {},
  feedback: {},
  index: 0
});

export function createStorage(backend) {
  // Navegação privada ou bloqueio de dados podem lançar exceções.
  const safely = (action, fallback) => {
    try {
      return action();
    } catch {
      return fallback;
    }
  };

  return {
    load() {
      return safely(() => {
        const data = JSON.parse(backend.getItem(STORAGE_KEY));
        return data?.version === 1 ? { ...emptyState(), ...data } : emptyState();
      }, emptyState());
    },
    /** Só grava se o usuário optou; ao desligar, apaga o que havia. */
    save(state) {
      return safely(() => {
        if (state.save) backend.setItem(STORAGE_KEY, JSON.stringify(state));
        else backend.removeItem(STORAGE_KEY);
        return true;
      }, false);
    },
    clear() {
      return safely(() => {
        backend.removeItem(STORAGE_KEY);
        backend.removeItem(THEME_KEY);
        return true;
      }, false);
    }
  };
}
