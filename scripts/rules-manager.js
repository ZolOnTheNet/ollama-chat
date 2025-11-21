// rules-manager.js

class GameRulesManager {
  constructor() {
    this.config = null;
    this.currentLanguage = game.i18n.lang;
    this.conversationHistory = [];
  }
  
  /**
   * Initialise le système de règles
   */
  async initialize() {
    // 1. Récupérer la config sauvegardée
    let savedConfig = game.settings.get('ollama-chat', 'rulesConfiguration');
    
    if (!savedConfig) {
      // 2. Première utilisation : charger depuis le template
      const selectedSystem = game.settings.get('ollama-chat', 'selectedGameSystem');
      const systemId = selectedSystem === 'auto' ? game.system.id : selectedSystem;
      
      savedConfig = await this.loadTemplateRules(systemId);
      
      // 3. Sauvegarder
      await game.settings.set('ollama-chat', 'rulesConfiguration', savedConfig);
    }
    
    this.config = savedConfig;
    this.currentLanguage = game.settings.get('ollama-chat', 'userLanguage');
    
    console.log('Ollama Chat | Rules loaded:', this.config.name);
  }
  
  /**
   * Charge un template de règles depuis un fichier JSON
   */
  async loadTemplateRules(systemId) {
    try {
      const response = await fetch(`modules/ollama-chat/rpg/${systemId}.json`);
      if (!response.ok) {
        console.warn(`No rules template found for ${systemId}, using generic`);
        return this.getGenericTemplate();
      }
      return await response.json();
    } catch (error) {
      console.error('Error loading rules template:', error);
      return this.getGenericTemplate();
    }
  }
  
  /**
   * Template générique si aucun système trouvé
   */
  getGenericTemplate() {
    return {
      id: 'generic',
      name: 'Generic TTRPG',
      version: '1.0.0',
      defaultLanguage: game.i18n.lang,
      languages: { [game.i18n.lang]: 'Current Language' },
      sections: {
        core: {
          id: 'core',
          priority: 100,
          names: { [game.i18n.lang]: 'Core Rules' },
          content: { [game.i18n.lang]: 'Add your game rules here...' },
          keywords: { [game.i18n.lang]: [] }
        }
      },
      metadata: {
        author: 'User',
        source: 'Custom',
        lastUpdate: new Date().toISOString()
      }
    };
  }
  
  /**
   * Sauvegarde la configuration modifiée
   */
  async saveConfiguration(newConfig) {
    this.config = newConfig;
    await game.settings.set('ollama-chat', 'rulesConfiguration', newConfig);
    ui.notifications.info('Rules configuration saved');
  }
  
  /**
   * Détecte les sections pertinentes selon le contexte
   */
  getRelevantSections(userMessage, sceneContext = {}) {
    const sections = [];
    const lang = this.currentLanguage;
    
    // 1. Toujours inclure le core
    const coreSection = this.config.sections.core;
    if (coreSection) {
      sections.push({
        ...coreSection,
        displayName: coreSection.names[lang] || coreSection.names[this.config.defaultLanguage],
        text: coreSection.content[lang] || coreSection.content[this.config.defaultLanguage]
      });
    }
    
    // 2. Détecter les catégories via keywords
    const detectedCategories = this.detectCategories(userMessage, lang);
    
    // 3. Ajouter contexte de scène
    if (sceneContext.type) {
      detectedCategories.add(sceneContext.type);
    }
    
    // 4. Analyser l'historique récent
    const historyCategories = this.analyzeRecentHistory(3, lang);
    historyCategories.forEach(cat => detectedCategories.add(cat));
    
    // 5. Récupérer les sections correspondantes
    for (const [sectionId, section] of Object.entries(this.config.sections)) {
      if (sectionId === 'core') continue;
      
      const isRelevant = detectedCategories.has(sectionId);
      
      if (isRelevant) {
        sections.push({
          ...section,
          displayName: section.names[lang] || section.names[this.config.defaultLanguage],
          text: section.content[lang] || section.content[this.config.defaultLanguage]
        });
      }
    }
    
    // 6. Trier par priorité
    sections.sort((a, b) => b.priority - a.priority);
    
    return sections;
  }
  
  /**
   * Détecte les catégories à partir des mots-clés
   */
  detectCategories(message, language) {
    const categories = new Set();
    const lowerMessage = message.toLowerCase();
    
    for (const [sectionId, section] of Object.entries(this.config.sections)) {
      const keywords = section.keywords[language] || 
                      section.keywords[this.config.defaultLanguage] || 
                      [];
      
      const found = keywords.some(keyword => 
        lowerMessage.includes(keyword.toLowerCase())
      );
      
      if (found) {
        categories.add(sectionId);
      }
    }
    
    return categories;
  }
  
  /**
   * Analyse l'historique de conversation
   */
  analyzeRecentHistory(count, language) {
    const categories = new Set();
    const recent = this.conversationHistory.slice(-count);
    
    recent.forEach(msg => {
      const detected = this.detectCategories(msg.content, language);
      detected.forEach(cat => categories.add(cat));
    });
    
    return categories;
  }
  
  /**
   * Construit le prompt système avec les sections pertinentes
   */
  buildSystemPrompt(relevantSections) {
    const lang = this.currentLanguage;
    
    let prompt = `You are a Game Master assistant for ${this.config.name}.\n`;
    prompt += `Respond in ${this.config.languages[lang] || lang}.\n\n`;
    prompt += "=== APPLICABLE RULES ===\n\n";
    
    relevantSections.forEach(section => {
      prompt += `## ${section.displayName}\n`;
      prompt += `${section.text}\n\n`;
    });
    
    return prompt;
  }
  
  /**
   * Ajoute un message à l'historique
   */
  addToHistory(role, content) {
    this.conversationHistory.push({ 
      role, 
      content, 
      timestamp: Date.now() 
    });
    
    // Limiter à 10 messages
    if (this.conversationHistory.length > 10) {
      this.conversationHistory.shift();
    }
  }
  
  /**
   * Change la langue courante
   */
  setLanguage(language) {
    if (this.config.languages[language]) {
      this.currentLanguage = language;
    }
  }
  
  /**
   * Exporte la configuration pour partage
   */
  exportConfiguration() {
    const dataStr = JSON.stringify(this.config, null, 2);
    const blob = new Blob([dataStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    
    const a = document.createElement('a');
    a.href = url;
    a.download = `${this.config.id}-rules.json`;
    a.click();
    
    URL.revokeObjectURL(url);
  }
  
  /**
   * Importe une configuration
   */
  async importConfiguration(file) {
    const text = await file.text();
    const config = JSON.parse(text);
    
    // Validation basique
    if (!config.sections || !config.id) {
      throw new Error('Invalid configuration file');
    }
    
    await this.saveConfiguration(config);
    ui.notifications.info(`Rules imported: ${config.name}`);
  }
}