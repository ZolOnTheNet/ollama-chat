
// settings.js

Hooks.once('init', () => {
  
  // 1. Système de jeu sélectionné
  game.settings.register('ollama-chat', 'selectedGameSystem', {
    name: 'OLLAMA_CHAT.Settings.GameSystem',
    hint: 'OLLAMA_CHAT.Settings.GameSystemHint',
    scope: 'world',
    config: true,
    type: String,
    choices: {
      'auto': 'Auto-détection',
      'daggerheart': 'Daggerheart',
      'dnd5e': 'D&D 5e',
      'custom': 'Configuration personnalisée'
    },
    default: 'auto',
    onChange: value => {
      // Recharger les règles
      game.ollamaChat.rulesManager.loadSystemRules(value);
    }
  });
  
  // 2. Langue utilisateur
  game.settings.register('ollama-chat', 'userLanguage', {
    name: 'OLLAMA_CHAT.Settings.Language',
    hint: 'OLLAMA_CHAT.Settings.LanguageHint',
    scope: 'world',
    config: true,
    type: String,
    default: game.i18n.lang, // Détection auto
    onChange: value => {
      game.ollamaChat.rulesManager.setLanguage(value);
    }
  });
  
  // 3. Configuration complète des règles (éditable)
  game.settings.register('ollama-chat', 'rulesConfiguration', {
    scope: 'world',
    config: false, // Pas dans le menu classique
    type: Object,
    default: null // Sera rempli au premier chargement
  });
  
  // 4. Bouton pour ouvrir l'éditeur de règles
  game.settings.registerMenu('ollama-chat', 'rulesEditor', {
    name: 'OLLAMA_CHAT.Settings.EditRules',
    label: 'OLLAMA_CHAT.Settings.EditRulesButton',
    hint: 'OLLAMA_CHAT.Settings.EditRulesHint',
    icon: 'fas fa-book',
    type: RulesEditorApplication,
    restricted: true // Seulement GM
  });
});