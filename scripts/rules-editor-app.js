// rules-editor-app.js

class RulesEditorApplication extends FormApplication {
  static get defaultOptions() {
    return mergeObject(super.defaultOptions, {
      id: 'rules-editor',
      title: 'Edit Rules Configuration',
      template: 'modules/ollama-chat/templates/rules-editor.html',
      width: 800,
      height: 600,
      tabs: [{navSelector: '.tabs', contentSelector: '.content', initial: 'general'}],
      submitOnChange: false,
      closeOnSubmit: false
    });
  }
  
  getData() {
    const config = game.ollamaChat.rulesManager.config;
    const currentLang = game.ollamaChat.rulesManager.currentLanguage;
    
    return {
      config: config,
      currentLang: currentLang,
      sections: Object.values(config.sections),
      languages: config.languages
    };
  }
  
  activateListeners(html) {
    super.activateListeners(html);
    
    // Ajouter une section
    html.find('.add-section').click(this._onAddSection.bind(this));
    
    // Supprimer une section
    html.find('.delete-section').click(this._onDeleteSection.bind(this));
    
    // Ajouter un mot-clé
    html.find('.add-keyword').click(this._onAddKeyword.bind(this));
    
    // Supprimer un mot-clé
    html.find('.delete-keyword').click(this._onDeleteKeyword.bind(this));
    
    // Ajouter une langue
    html.find('.add-language').click(this._onAddLanguage.bind(this));
    
    // Import/Export
    html.find('.export-config').click(this._onExport.bind(this));
    html.find('.import-config').click(this._onImport.bind(this));
    
    // Reset to template
    html.find('.reset-template').click(this._onReset.bind(this));
  }
  
  async _onAddSection(event) {
    event.preventDefault();
    // Dialog pour créer une nouvelle section
    // ...
  }
  
  async _onDeleteSection(event) {
    event.preventDefault();
    const sectionId = $(event.currentTarget).data('section-id');
    // Confirmation et suppression
    // ...
  }
  
  async _onAddKeyword(event) {
    event.preventDefault();
    // Ajouter un mot-clé dans la langue courante
    // ...
  }
  
  async _onExport(event) {
    event.preventDefault();
    game.ollamaChat.rulesManager.exportConfiguration();
  }
  
  async _onImport(event) {
    event.preventDefault();
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.json';
    input.onchange = async (e) => {
      const file = e.target.files[0];
      await game.ollamaChat.rulesManager.importConfiguration(file);
      this.render();
    };
    input.click();
  }
  
  async _onReset(event) {
    event.preventDefault();
    const confirm = await Dialog.confirm({
      title: 'Reset to Template',
      content: 'Are you sure? This will erase all your modifications.',
    });
    
    if (confirm) {
      const systemId = game.settings.get('ollama-chat', 'selectedGameSystem');
      const template = await game.ollamaChat.rulesManager.loadTemplateRules(systemId);
      await game.ollamaChat.rulesManager.saveConfiguration(template);
      this.render();
    }
  }
  
  async _updateObject(event, formData) {
    // Mettre à jour la configuration avec les données du formulaire
    const config = game.ollamaChat.rulesManager.config;
    
    // Parser formData et mettre à jour config
    // ...
    
    await game.ollamaChat.rulesManager.saveConfiguration(config);
    ui.notifications.info('Configuration updated');
  }
}