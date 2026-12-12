// Tema branco ou preto. Script comum, no <head>, para a tela não piscar na cor errada.
(function () {
  var KEY = 'espelho:tema';
  var root = document.documentElement;
  var system = window.matchMedia('(prefers-color-scheme: dark)');
  var chosen = null;
  try {
    chosen = window.localStorage.getItem(KEY);
  } catch (error) { /* armazenamento bloqueado: segue o aparelho */ }

  var button;
  function apply() {
    var theme = chosen === 'dark' || chosen === 'light' ? chosen : system.matches ? 'dark' : 'light';
    root.dataset.theme = theme;
    // O rótulo diz o que o clique faz.
    if (button) button.textContent = theme === 'dark' ? 'Tema branco' : 'Tema preto';
  }

  apply();
  system.addEventListener('change', apply);

  document.addEventListener('DOMContentLoaded', function () {
    button = document.querySelector('[data-theme-toggle]');
    button.addEventListener('click', function () {
      chosen = root.dataset.theme === 'dark' ? 'light' : 'dark';
      try {
        window.localStorage.setItem(KEY, chosen);
      } catch (error) { /* a escolha vale só até fechar a página */ }
      apply();
    });
    button.hidden = false;
    apply();
  });
})();
