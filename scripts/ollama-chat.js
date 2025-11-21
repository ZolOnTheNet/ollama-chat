/**
 * Module Ollama Chat pour FoundryVTT v13
 * Permet d'interagir avec un serveur Ollama local
 */

class OllamaChat {
  constructor() {
    this.aiProvider = 'ollama';
    this.baseUrl = 'http://localhost:3100';
    this.apiUrl = '';
    this.apiKey = '';
    this.currentModel = 'llama3.2';
    this.conversations = new Map();
    this.currentConversation = [];
    this.savedConversations = new Map();
    this.sessionVariables = {
      temperature: 0.8,
      top_k: 40,
      top_p: 0.9,
      repeat_penalty: 1.1,
      seed: -1,
      num_predict: -1,
      num_ctx: 2048
    };
    
    // Gestion de la conversation
    this.conversationEnabled = true;
    this.conversationSummary = '';
    this.maxRecentMessages = 10;
    this.summaryInterval = 20;
    this.lastSummaryAt = 0;
    
    // Configuration des fournisseurs d'API
    this.apiProviders = {
      ollama: {
        name: 'Ollama (Local)',
        baseUrl: 'http://localhost:3100',
        chatEndpoint: '/v1/chat/completions',
        modelsEndpoint: '/v1/models',
        requiresApiKey: false,
        supportsStreaming: true,
        supportsColonCommands: true
      },
      lmstudio: {
        name: 'LM Studio',
        baseUrl: 'http://localhost:3100',
        chatEndpoint: '/v1/chat/completions',
        modelsEndpoint: '/v1/models',
        requiresApiKey: false,
        supportsStreaming: true,
        supportsColonCommands: false
      },
      localai: {
        name: 'LocalAI',
        baseUrl: 'http://localhost:3100',
        chatEndpoint: '/v1/chat/completions',
        modelsEndpoint: '/v1/models',
        requiresApiKey: false,
        supportsStreaming: true,
        supportsColonCommands: false
      },
      vllm: {
        name: 'vLLM',
        baseUrl: 'http://localhost:3100',
        chatEndpoint: '/v1/chat/completions',
        modelsEndpoint: '/v1/models',
        requiresApiKey: false,
        supportsStreaming: true,
        supportsColonCommands: false
      },
      textgen: {
        name: 'Text-Generation-WebUI',
        baseUrl: 'http://localhost:3100',
        chatEndpoint: '/v1/chat/completions',
        modelsEndpoint: '/v1/models',
        requiresApiKey: false,
        supportsStreaming: true,
        supportsColonCommands: false
      },
      jan: {
        name: 'Jan',
        baseUrl: 'http://localhost:3100',
        chatEndpoint: '/v1/chat/completions',
        modelsEndpoint: '/v1/models',
        requiresApiKey: false,
        supportsStreaming: true,
        supportsColonCommands: false
      },
      llamafile: {
        name: 'Llamafile',
        baseUrl: 'http://localhost:3100',
        chatEndpoint: '/v1/chat/completions',
        modelsEndpoint: '/v1/models',
        requiresApiKey: false,
        supportsStreaming: true,
        supportsColonCommands: false
      },
      llamacpp: {
        name: 'llama.cpp',
        baseUrl: 'http://localhost:3100',
        chatEndpoint: '/v1/chat/completions',
        modelsEndpoint: '/v1/models',
        requiresApiKey: false,
        supportsStreaming: true,
        supportsColonCommands: false
      },
      gpt4all: {
        name: 'GPT4All',
        baseUrl: 'http://localhost:3100',
        chatEndpoint: '/v1/chat/completions',
        modelsEndpoint: '/v1/models',
        requiresApiKey: false,
        supportsStreaming: true,
        supportsColonCommands: false
      },
      openai: {
        name: 'OpenAI',
        baseUrl: 'https://api.openai.com/v1',
        chatEndpoint: '/chat/completions',
        modelsEndpoint: '/models',
        requiresApiKey: true,
        supportsStreaming: true,
        supportsColonCommands: false
      },
      anthropic: {
        name: 'Anthropic',
        baseUrl: 'https://api.anthropic.com/v1',
        chatEndpoint: '/messages',
        modelsEndpoint: '/models',
        requiresApiKey: true,
        supportsStreaming: true,
        supportsColonCommands: false
      },
      mistral: {
        name: 'Mistral AI',
        baseUrl: 'https://api.mistral.ai/v1',
        chatEndpoint: '/chat/completions',
        modelsEndpoint: '/models',
        requiresApiKey: true,
        supportsStreaming: true,
        supportsColonCommands: false
      },
      custom: {
        name: 'Custom API',
        baseUrl: '',
        chatEndpoint: '/v1/chat/completions',
        modelsEndpoint: '/v1/models',
        requiresApiKey: false,
        supportsStreaming: true,
        supportsColonCommands: false
      }
    };
  }

  /**
   * Initialise le module
   */
  init() {
    console.log("Ollama Chat | Module initialisé");
    
    // Enregistrer les paramètres du module
    game.settings.register("ollama-chat", "aiProvider", {
      name: game.i18n.localize("ollama-chat.settings.aiProvider.name"),
      hint: game.i18n.localize("ollama-chat.settings.aiProvider.hint"),
      scope: "client",
      config: true,
      type: String,
      choices: {
        ollama: game.i18n.localize("ollama-chat.settings.aiProvider.choices.ollama"),
        lmstudio: game.i18n.localize("ollama-chat.settings.aiProvider.choices.lmstudio"),
        localai: game.i18n.localize("ollama-chat.settings.aiProvider.choices.localai"),
        vllm: game.i18n.localize("ollama-chat.settings.aiProvider.choices.vllm"),
        textgen: game.i18n.localize("ollama-chat.settings.aiProvider.choices.textgen"),
        jan: game.i18n.localize("ollama-chat.settings.aiProvider.choices.jan"),
        llamafile: game.i18n.localize("ollama-chat.settings.aiProvider.choices.llamafile"),
        llamacpp: game.i18n.localize("ollama-chat.settings.aiProvider.choices.llamacpp"),
        gpt4all: game.i18n.localize("ollama-chat.settings.aiProvider.choices.gpt4all"),
        openai: game.i18n.localize("ollama-chat.settings.aiProvider.choices.openai"),
        anthropic: game.i18n.localize("ollama-chat.settings.aiProvider.choices.anthropic"),
        mistral: game.i18n.localize("ollama-chat.settings.aiProvider.choices.mistral"),
        custom: game.i18n.localize("ollama-chat.settings.aiProvider.choices.custom")
      },
      default: "ollama"
    });

    game.settings.register("ollama-chat", "serverUrl", {
      name: game.i18n.localize("ollama-chat.settings.serverUrl.name"),
      hint: game.i18n.localize("ollama-chat.settings.serverUrl.hint"),
      scope: "client",
      config: true,
      type: String,
      default: "http://localhost:3100"
    });

    game.settings.register("ollama-chat", "apiUrl", {
      name: game.i18n.localize("ollama-chat.settings.apiUrl.name"),
      hint: game.i18n.localize("ollama-chat.settings.apiUrl.hint"),
      scope: "client",
      config: true,
      type: String,
      default: ""
    });

    game.settings.register("ollama-chat", "apiKey", {
      name: game.i18n.localize("ollama-chat.settings.apiKey.name"),
      hint: game.i18n.localize("ollama-chat.settings.apiKey.hint"),
      scope: "client",
      config: true,
      type: String,
      default: ""
    });

    game.settings.register("ollama-chat", "defaultModel", {
      name: game.i18n.localize("ollama-chat.settings.defaultModel.name"),
      hint: game.i18n.localize("ollama-chat.settings.defaultModel.hint"),
      scope: "client",
      config: true,
      type: String,
      default: "llama3.2"
    });

    game.settings.register("ollama-chat", "showSendingNotif", {
      name: "Afficher notification d'envoi",
      hint: "Affiche 'Envoi du message à Ollama...' à chaque requête",
      scope: "client",
      config: true,
      type: Boolean,
      default: false
    });

    game.settings.register("ollama-chat", "savedConversations", {
      name: "Conversations sauvegardées",
      hint: "Stockage des conversations sauvegardées",
      scope: "client",
      config: false,
      type: Object,
      default: {}
    });

    // Initialiser les paramètres depuis les settings
    this.aiProvider = game.settings.get("ollama-chat", "aiProvider");
    this.baseUrl = game.settings.get("ollama-chat", "serverUrl");
    this.apiUrl = game.settings.get("ollama-chat", "apiUrl");
    this.apiKey = game.settings.get("ollama-chat", "apiKey");
    this.currentModel = game.settings.get("ollama-chat", "defaultModel");
    this.showSendingNotif = game.settings.get("ollama-chat", "showSendingNotif");
    
    // Charger les conversations sauvegardées
    const saved = game.settings.get("ollama-chat", "savedConversations");
    this.savedConversations = new Map(Object.entries(saved));
  }

  /**
   * Détermine la méthode de connexion utilisée
   */
  getConnectionMethod() {
    switch (this.aiProvider) {
      case 'ollama':
        const isUsingProxy = this.baseUrl.includes(':3100') || this.baseUrl.includes(':8080');
        return isUsingProxy ? 'Via Proxy Python (CORS résolu)' : 'Direct Ollama (peut avoir des problèmes CORS)';
      case 'openai':
        return 'API OpenAI Directe (HTTPS)';
      case 'anthropic':
        return 'API Claude Directe (HTTPS)';
      case 'mistral':
        return 'API Mistral Directe (HTTPS)';
      case 'custom':
        return 'API Personnalisée';
      default:
        return 'Connexion inconnue';
    }
  }

  /**
   * Obtient l'URL API effective utilisée
   */
  getEffectiveApiUrl() {
    const providerConfig = this.getCurrentProviderConfig();
    return providerConfig.baseUrl;
  }

  /**
   * Obtient l'endpoint de chat complet
   */
  getChatEndpoint() {
    const providerConfig = this.getCurrentProviderConfig();
    const endpoint = this.aiProvider === 'ollama' ? '/api/chat' : providerConfig.chatEndpoint;
    return `${providerConfig.baseUrl}${endpoint}`;
  }

  /**
   * Obtient l'endpoint des modèles complet
   */
  getModelsEndpoint() {
    const providerConfig = this.getCurrentProviderConfig();
    return `${providerConfig.baseUrl}${providerConfig.modelsEndpoint}`;
  }

  /**
   * Obtient les informations détaillées de connexion pour l'affichage debug
   */
  getDetailedConnectionInfo() {
    switch (this.aiProvider) {
      case 'ollama':
        const isUsingProxy = this.baseUrl.includes(':3100') || this.baseUrl.includes(':8080');
        if (isUsingProxy) {
          return `📡 ${game.i18n.localize('ollama-chat.debug.proxyConfigured')}<br>🔗 Connexion: ${this.baseUrl} → Ollama local`;
        } else {
          return `🔗 ${game.i18n.localize('ollama-chat.debug.directUrl')}<br>⚠️ Risque de problèmes CORS`;
        }
      
      case 'openai':
        return `🌐 OpenAI API: ${this.getEffectiveApiUrl()}<br>🔑 Authentification: Bearer Token ${this.apiKey ? '(configurée)' : '(manquante)'}`;
      
      case 'anthropic':
        return `🧠 Claude API: ${this.getEffectiveApiUrl()}<br>🔑 Authentification: x-api-key ${this.apiKey ? '(configurée)' : '(manquante)'}`;
      
      case 'mistral':
        return `🔶 Mistral API: ${this.getEffectiveApiUrl()}<br>🔑 Authentification: Bearer Token ${this.apiKey ? '(configurée)' : '(manquante)'}`;
      
      case 'custom':
        return `⚙️ API Personnalisée: ${this.getEffectiveApiUrl()}<br>🔑 Authentification: ${this.apiKey ? 'Configurée' : 'Non requise'}`;
      
      default:
        return `❓ Configuration inconnue`;
    }
  }

  /**
   * Affiche le statut du module au démarrage
   */
  async showStartupStatus() {
    const providerConfig = this.getCurrentProviderConfig();
    const connectionMethod = this.getConnectionMethod();
    const hasApiKey = !!this.apiKey;
    const conversationStatus = this.conversationEnabled ? 'Activé ✅' : 'Désactivé ❌';
    
    // Test rapide de connectivité (sans affichage détaillé)
    let connectivityIcon = '🔍';
    let connectivityStatus = 'Test en cours...';
    
    try {
      const testResults = await this.performConnectivityTests();
      
      if (testResults.overallStatus.includes('✅')) {
        connectivityIcon = '✅';
        connectivityStatus = 'Connecté';
      } else if (testResults.overallStatus.includes('⚠️')) {
        connectivityIcon = '⚠️';
        connectivityStatus = 'Problème détecté';
      } else {
        connectivityIcon = '❌';
        connectivityStatus = 'Non accessible';
      }
    } catch (error) {
      connectivityIcon = '❌';
      connectivityStatus = 'Erreur de test';
    }

    await ChatMessage.create({
      user: game.user.id,
      speaker: {
        alias: '🚀 Module IA - Statut de Démarrage'
      },
      content: `<div class="ollama-info" style="font-size: 12px; background: linear-gradient(135deg, #1e3a8a 0%, #1e40af 100%); border-left: 4px solid #3b82f6; color: white;">
        <h4 style="color: #dbeafe; margin-bottom: 10px;">📊 État du Module Multi-IA</h4>
        
        <strong>🤖 Fournisseur Actif:</strong> ${providerConfig.name} (${this.aiProvider})<br>
        <strong>🔗 Méthode de Connexion:</strong> ${connectionMethod}<br>
        <strong>🌐 URL Active:</strong> ${this.getEffectiveApiUrl()}<br>
        <strong>🔑 Authentification:</strong> ${hasApiKey ? 'Configurée ✅' : (providerConfig.requiresApiKey ? 'Requise ❌' : 'Non requise ✅')}<br>
        <strong>📋 Modèle par Défaut:</strong> ${this.currentModel}<br>
        <strong>💬 Mode Conversation:</strong> ${conversationStatus}<br>
        <strong>${connectivityIcon} Connectivité:</strong> ${connectivityStatus}<br>
        
        <hr style="border-color: #3b82f6; margin: 10px 0;">
        
        <strong>🛠️ Commandes Rapides:</strong><br>
        • <code>/ia -debug</code> - Diagnostic complet<br>
        • <code>/ia -conv status</code> - État conversation<br>
        • <code>/ia -list</code> - Modèles disponibles<br>
        • <code>/ia -help</code> - Aide complète<br>
        
        ${connectivityStatus === 'Non accessible' ? 
          '<br><strong style="color: #fbbf24;">⚠️ Action Requise:</strong> Vérifiez la configuration ou lancez le proxy pour Ollama' :
          '<br><em style="color: #86efac;">✨ Prêt pour l\'utilisation !</em>'
        }
      </div>`,
      type: CONST.CHAT_MESSAGE_TYPES.OTHER
    });
  }

  /**
   * Obtient la configuration du fournisseur d'API actuel
   */
  getCurrentProviderConfig() {
    const provider = this.apiProviders[this.aiProvider];
    let url = provider.baseUrl;
    
    // Pour Ollama ou custom, utiliser l'URL configurée dans les paramètres
    if (this.aiProvider === 'ollama') {
      url = this.baseUrl;
    } else if (this.aiProvider === 'custom') {
      url = this.apiUrl || this.baseUrl;
    } else if (this.apiUrl) {
      // Pour les autres fournisseurs, utiliser l'URL personnalisée si fournie
      url = this.apiUrl;
    }
    
    return {
      ...provider,
      baseUrl: url
    };
  }

  /**
   * Prépare les en-têtes HTTP pour une requête API
   */
  getApiHeaders() {
    const headers = {
      'Content-Type': 'application/json'
    };
    
    const providerConfig = this.getCurrentProviderConfig();
    
    if (providerConfig.requiresApiKey && this.apiKey) {
      switch (this.aiProvider) {
        case 'openai':
          headers['Authorization'] = `Bearer ${this.apiKey}`;
          break;
        case 'anthropic':
          headers['x-api-key'] = this.apiKey;
          headers['anthropic-version'] = '2023-06-01';
          break;
        case 'mistral':
          headers['Authorization'] = `Bearer ${this.apiKey}`;
          break;
        default:
          headers['Authorization'] = `Bearer ${this.apiKey}`;
      }
    }
    
    return headers;
  }

  /**
   * Prépare le corps de la requête selon le fournisseur d'API
   */
  prepareRequestBody(messages) {
    const providerConfig = this.getCurrentProviderConfig();
    let requestBody;
    
    switch (this.aiProvider) {
      case 'anthropic':
        // Claude utilise un format différent
        requestBody = {
          model: this.currentModel,
          max_tokens: this.sessionVariables.num_predict > 0 ? this.sessionVariables.num_predict : 4096,
          messages: messages
        };
        
        // Ajouter les paramètres Claude supportés
        if (this.sessionVariables.temperature !== 0.8) {
          requestBody.temperature = this.sessionVariables.temperature;
        }
        if (this.sessionVariables.top_p !== 0.9) {
          requestBody.top_p = this.sessionVariables.top_p;
        }
        break;
        
      case 'ollama':
        // Format Ollama avec options spécifiques
        requestBody = {
          model: this.currentModel,
          messages: messages,
          stream: false,
          options: {}
        };
        
        // Ajouter les variables de session Ollama
        Object.entries(this.sessionVariables).forEach(([key, value]) => {
          const defaults = {
            temperature: 0.8, top_k: 40, top_p: 0.9, repeat_penalty: 1.1,
            seed: -1, num_predict: -1, num_ctx: 2048
          };
          if (value !== defaults[key]) {
            requestBody.options[key] = value;
          }
        });
        break;
        
      default:
        // Format OpenAI standard (utilisé par OpenAI, Mistral, etc.)
        requestBody = {
          model: this.currentModel,
          messages: messages,
          stream: false
        };
        
        // Ajouter les paramètres compatibles OpenAI
        if (this.sessionVariables.temperature !== 0.8) {
          requestBody.temperature = this.sessionVariables.temperature;
        }
        if (this.sessionVariables.top_p !== 0.9) {
          requestBody.top_p = this.sessionVariables.top_p;
        }
        if (this.sessionVariables.num_predict > 0) {
          requestBody.max_tokens = this.sessionVariables.num_predict;
        }
    }
    
    return requestBody;
  }

  /**
   * Extrait la réponse de l'IA selon le format du fournisseur
   */
  extractAIResponse(data) {
    switch (this.aiProvider) {
      case 'anthropic':
        return data.content?.[0]?.text || data.content || '';
      case 'ollama':
        return data.message?.content || '';
      default:
        // Format OpenAI standard
        return data.choices?.[0]?.message?.content || '';
    }
  }

  /**
   * Envoie un message au fournisseur d'IA configuré et affiche la réponse
   */
  async sendToAI(message) {
    try {
      // Déterminer si on utilise le mode conversation
      let messagesToSend;
      
      if (this.conversationEnabled) {
        // Mode conversation: ajouter à l'historique
        this.currentConversation.push({
          role: "user",
          content: message,
          timestamp: Date.now()
        });
        messagesToSend = this.currentConversation;
      } else {
        // Mode sans conversation: message isolé
        messagesToSend = [{
          role: "user",
          content: message
        }];
      }

      if (this.showSendingNotif) {
        const providerName = this.apiProviders[this.aiProvider].name;
        const mode = this.conversationEnabled ? 'avec contexte' : 'sans contexte';
        ui.notifications.info(`Envoi du message vers ${providerName} (${mode})...`);
      }

      const providerConfig = this.getCurrentProviderConfig();
      const endpoint = this.aiProvider === 'ollama' ? '/api/chat' : providerConfig.chatEndpoint;
      const requestBody = this.prepareRequestBody(messagesToSend);
      const headers = this.getApiHeaders();

      console.log(`AI Chat | Requête vers ${this.aiProvider}:`, {
        url: `${providerConfig.baseUrl}${endpoint}`,
        body: requestBody
      });

      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 120000); // 120 secondes

      const response = await fetch(`${providerConfig.baseUrl}${endpoint}`, {
        method: 'POST',
        headers: headers,
        mode: 'cors',
        body: JSON.stringify(requestBody),
        signal: controller.signal
      });

      clearTimeout(timeoutId);

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`Erreur ${response.status}: ${errorText}`);
      }

      const data = await response.json();
      const aiResponse = this.extractAIResponse(data);

      if (!aiResponse) {
        throw new Error('Réponse vide ou format invalide');
      }

      // Seulement sauvegarder la réponse si le mode conversation est activé
      if (this.conversationEnabled) {
        this.currentConversation.push({
          role: "assistant",
          content: aiResponse,
          timestamp: Date.now()
        });
      }

      await ChatMessage.create({
        user: game.user.id,
        speaker: {
          alias: `🤖 ${this.apiProviders[this.aiProvider].name} (${this.currentModel})`
        },
        content: `<div class="ollama-response">
          <strong>${game.i18n.localize("ollama-chat.ui.yourMessage")}</strong> ${message}<br><br>
          <strong>${game.i18n.localize("ollama-chat.ui.aiResponse")}</strong><br>
          ${aiResponse.replace(/\n/g, '<br>')}
        </div>`,
        type: CONST.CHAT_MESSAGE_TYPES.OTHER
      });

    } catch (error) {
      console.error(`AI Chat | Erreur ${this.aiProvider}:`, error);

      if (error.name === 'AbortError') {
        ui.notifications.error(`Timeout: ${this.apiProviders[this.aiProvider].name} n'a pas répondu dans les 120 secondes`);
      } else {
        ui.notifications.error(`Erreur ${this.apiProviders[this.aiProvider].name}: ${error.message}`);
      }
    }
  }

  /**
   * Liste les modèles disponibles selon le fournisseur configuré
   */
  async listModels() {
    try {
      const providerConfig = this.getCurrentProviderConfig();
      const headers = this.getApiHeaders();
      
      console.log(`AI Chat | Demande liste modèles ${this.aiProvider}:`, `${providerConfig.baseUrl}${providerConfig.modelsEndpoint}`);

      const response = await fetch(`${providerConfig.baseUrl}${providerConfig.modelsEndpoint}`, {
        method: 'GET',
        mode: 'cors',
        headers: headers
      });
      
      console.log(`AI Chat | Réponse modèles ${this.aiProvider}:`, response.status);

      if (!response.ok) {
        throw new Error(`Erreur serveur: ${response.status}`);
      }

      const data = await response.json();
      console.log(`AI Chat | Données modèles ${this.aiProvider}:`, data);
      
      let models;
      let providerInfo = '';
      
      switch (this.aiProvider) {
        case 'anthropic':
          // Claude n'a pas d'endpoint public pour lister les modèles
          models = ['claude-3-sonnet-20240229', 'claude-3-opus-20240229', 'claude-3-haiku-20240307'].join(', ');
          providerInfo = ' (Modèles courants)';
          break;
        case 'mistral':
          models = data.data ? data.data.map(model => model.id).join(', ') : 'mistral-large-latest, mistral-medium, mistral-small';
          break;
        default:
          // Format standard (OpenAI, Ollama via proxy)
          models = data.data ? data.data.map(model => model.id).join(', ') : 'Aucun modèle trouvé';
      }

      await ChatMessage.create({
        user: game.user.id,
        speaker: {
          alias: `🤖 ${this.apiProviders[this.aiProvider].name} - Modèles disponibles`
        },
        content: `<div class="ollama-info">
          <strong>Fournisseur:</strong> ${this.apiProviders[this.aiProvider].name}${providerInfo}<br>
          <strong>Modèles disponibles:</strong><br>
          ${models}
        </div>`,
        type: CONST.CHAT_MESSAGE_TYPES.OTHER
      });

    } catch (error) {
      console.error(`AI Chat | Erreur liste modèles ${this.aiProvider}:`, error);
      
      // Si c'est Claude ou un fournisseur sans endpoint public, donner des exemples
      if (this.aiProvider === 'anthropic' || error.message.includes('404')) {
        await ChatMessage.create({
          user: game.user.id,
          speaker: {
            alias: `🤖 ${this.apiProviders[this.aiProvider].name} - Modèles suggérés`
          },
          content: `<div class="ollama-info">
            <strong>Fournisseur:</strong> ${this.apiProviders[this.aiProvider].name}<br>
            <strong>Modèles suggérés:</strong><br>
            ${this.getDefaultModelsForProvider()}
          </div>`,
          type: CONST.CHAT_MESSAGE_TYPES.OTHER
        });
      } else {
        ui.notifications.error(`Erreur ${this.apiProviders[this.aiProvider].name}: ${error.message}`);
      }
    }
  }

  /**
   * Retourne des modèles par défaut pour chaque fournisseur
   */
  getDefaultModelsForProvider() {
    switch (this.aiProvider) {
      case 'openai':
        return 'gpt-4, gpt-4-turbo, gpt-3.5-turbo, gpt-4o';
      case 'anthropic':
        return 'claude-3-sonnet-20240229, claude-3-opus-20240229, claude-3-haiku-20240307';
      case 'mistral':
        return 'mistral-large-latest, mistral-medium-latest, mistral-small-latest';
      case 'ollama':
        return 'llama3.2, llama3.1, codellama, mistral, phi3';
      default:
        return 'Consultez la documentation de votre fournisseur';
    }
  }

  /**
   * Gère les commandes avec ":" (commandes Ollama directes ou fournisseur spécifiques)
   */
  async handleColonCommand(command, params) {
    // Les commandes : ne sont disponibles que pour Ollama
    const providerConfig = this.apiProviders[this.aiProvider];
    if (!providerConfig || !providerConfig.supportsColonCommands) {
      const providerName = providerConfig ? providerConfig.name : this.aiProvider;
      ChatMessage.create({
        content: `⚠️ <strong>Commande :${command} non disponible pour ce connecteur</strong><br>
                  Fournisseur actuel : <em>${providerName}</em><br>
                  <small>Les commandes ":" (pull, rm, list, show, etc.) sont uniquement disponibles avec <strong>Ollama</strong>.<br>
                  Veuillez gérer les modèles via l'interface native de ${providerName}.</small>`,
        whisper: [game.user.id],
        speaker: {alias: "System"}
      });
      return;
    }
    const baseUrl = this.baseUrl.replace('/v1/chat/completions', '').replace('/api/chat', '');
    
    switch (command) {
      case 'list':
        await this.ollamaDirectCommand('GET', '/api/tags', null, 'Liste des modèles');
        break;

      case 'pull':
        if (params.length === 0) {
          ui.notifications.warn(game.i18n.localize("ollama-chat.notifications.pullUsage"));
          return;
        }
        await this.ollamaDirectCommand('POST', '/api/pull', {name: params[0]}, `Téléchargement de ${params[0]}`);
        break;

      case 'create':
        if (params.length < 2) {
          ui.notifications.warn(game.i18n.localize("ollama-chat.notifications.createUsage"));
          return;
        }
        await this.ollamaDirectCommand('POST', '/api/create', {
          name: params[0],
          modelfile: params.slice(1).join(' ')
        }, `Création du modèle ${params[0]}`);
        break;

      case 'rm':
      case 'remove':
        if (params.length === 0) {
          ui.notifications.warn(game.i18n.localize("ollama-chat.notifications.removeUsage"));
          return;
        }
        await this.ollamaDirectCommand('DELETE', '/api/delete', {name: params[0]}, `Suppression de ${params[0]}`);
        break;

      case 'cp':
      case 'copy':
        if (params.length < 2) {
          ui.notifications.warn(game.i18n.localize("ollama-chat.notifications.copyUsage"));
          return;
        }
        await this.ollamaDirectCommand('POST', '/api/copy', {
          source: params[0],
          destination: params[1]
        }, `Copie de ${params[0]} vers ${params[1]}`);
        break;

      case 'show':
        if (params.length === 0) {
          ui.notifications.warn(game.i18n.localize("ollama-chat.notifications.showUsage"));
          return;
        }
        await this.ollamaDirectCommand('POST', '/api/show', {name: params[0]}, `Informations sur ${params[0]}`);
        break;

      case 'ps':
        await this.ollamaDirectCommand('GET', '/api/ps', null, 'Processus en cours');
        break;

      case 'help':
        this.showColonHelp();
        break;

      default:
        ui.notifications.error(game.i18n.format("ollama-chat.notifications.unknownColonCommand", {command: command}));
        this.showColonHelp();
    }
  }

  /**
   * Exécute une commande Ollama directe
   */
  async ollamaDirectCommand(method, endpoint, data, description) {
    try {
      ui.notifications.info(game.i18n.format("ollama-chat.notifications.processingCommand", {description: description}));
      
      const baseUrl = this.baseUrl.replace('/v1/chat/completions', '').replace('/api/chat', '');
      const url = baseUrl + endpoint;
      
      const options = {
        method: method,
        headers: {'Content-Type': 'application/json'}
      };
      
      if (data) {
        options.body = JSON.stringify(data);
      }
      
      const response = await fetch(url, options);
      
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }
      
      const result = await response.json();
      
      await ChatMessage.create({
        user: game.user.id,
        speaker: {alias: "🤖 Ollama Direct"},
        content: `<div class="ollama-info">
          <strong>${description}:</strong><br>
          <pre>${JSON.stringify(result, null, 2)}</pre>
        </div>`,
        type: CONST.CHAT_MESSAGE_TYPES.OTHER
      });
      
    } catch (error) {
      ui.notifications.error(game.i18n.format("ollama-chat.notifications.commandError", {description: description, error: error.message}));
    }
  }

  /**
   * Affiche l'aide
   */
  showHelp() {
    const helpText = `
      <div class="ollama-help" style="font-size: 12px;">
        <h4>${game.i18n.localize("ollama-chat.help.mainTitle")}</h4>
        <em>💡 ${game.i18n.localize("ollama-chat.help.commandsAvailable")}</em><br><br>

        <strong>${game.i18n.localize("ollama-chat.help.basicCommands")}</strong><br>
        <code>/ia [message]</code> - ${game.i18n.localize("ollama-chat.help.sendMessage")}<br>
        <code>/ia -list</code> - ${game.i18n.localize("ollama-chat.help.listModels")}<br>
        <code>/ia -help</code> - ${game.i18n.localize("ollama-chat.help.showHelp")}<br>
        <code>/ia -debug</code> - ${game.i18n.localize("ollama-chat.help.debugInfo")}<br>
        <code>/ia -clear</code> - ${game.i18n.localize("ollama-chat.help.clearConversation")}<br>
        <code>/ia -set [var] [val]</code> - ${game.i18n.localize("ollama-chat.help.setVariable")}<br>

        <br><strong>${game.i18n.localize("ollama-chat.help.conversationTitle")}</strong><br>
        <code>/ia -conv [cmd]</code> - ${game.i18n.localize("ollama-chat.help.conversationCommands")}<br>
        <em>&nbsp;&nbsp;${game.i18n.localize("ollama-chat.help.conversationSubCommands")}</em><br>
        <em>&nbsp;&nbsp;<code>/ia -conv help</code> ${game.i18n.localize("ollama-chat.help.conversationHelpInfo")}</em><br>

        <br><strong>${game.i18n.localize("ollama-chat.help.directCommands")}</strong><br>
        <code>/ia :list</code> - ${game.i18n.localize("ollama-chat.help.listAllModels")}<br>
        <code>/ia :create [nom] [modelfile]</code> - ${game.i18n.localize("ollama-chat.help.createModel")}<br>
        <code>/ia :help</code> - ${game.i18n.localize("ollama-chat.help.fullHelp")}
      </div>
    `;

    ChatMessage.create({
      user: game.user.id,
      speaker: {
        alias: game.i18n.localize("ollama-chat.ui.help")
      },
      content: helpText,
      type: CONST.CHAT_MESSAGE_TYPES.OTHER
    });
  }

  /**
   * Affiche l'aide pour les commandes ":"
   */
  showColonHelp() {
    const helpText = `
      <div class="ollama-help" style="font-size: 12px;">
        <h4>${game.i18n.localize("ollama-chat.help.colonTitle")}</h4>
        <code>/ia :list</code> - ${game.i18n.localize("ollama-chat.help.listAllModels")}<br>
        <code>/ia :pull [modèle]</code> - ${game.i18n.localize("ollama-chat.help.pullModel")}<br>
        <code>/ia :create [nom] [modelfile]</code> - ${game.i18n.localize("ollama-chat.help.createModel")}<br>
        <code>/ia :rm [modèle]</code> - ${game.i18n.localize("ollama-chat.help.removeModel")}<br>
        <code>/ia :cp [source] [dest]</code> - ${game.i18n.localize("ollama-chat.help.copyModel")}<br>
        <code>/ia :show [modèle]</code> - ${game.i18n.localize("ollama-chat.help.showModel")}<br>
        <code>/ia :ps</code> - ${game.i18n.localize("ollama-chat.help.processStatus")}<br>
        <code>/ia :help</code> - ${game.i18n.localize("ollama-chat.help.colonHelp")}<br>
        <br><strong>${game.i18n.localize("ollama-chat.help.importantDifference")}</strong><br>
        <code>/ia -save</code> ${game.i18n.localize("ollama-chat.help.saveVsCreate")}
      </div>
    `;

    ChatMessage.create({
      user: game.user.id,
      speaker: {alias: "🔧 Ollama"},
      content: helpText,
      type: CONST.CHAT_MESSAGE_TYPES.OTHER
    });
  }

  /**
   * Efface la conversation courante
   */
  clearConversation() {
    const messageCount = this.currentConversation.length;
    this.currentConversation = [];
    
    ChatMessage.create({
      user: game.user.id,
      speaker: {
        alias: game.i18n.localize("ollama-chat.ui.conversationCleared")
      },
      content: `<div class="ollama-info">
        <strong>${game.i18n.localize("ollama-chat.ui.conversationClearedTitle")}:</strong><br>
        ${messageCount} ${game.i18n.localize("ollama-chat.ui.messagesDeleted")}
      </div>`,
      type: CONST.CHAT_MESSAGE_TYPES.OTHER
    });
    
    ui.notifications.info(game.i18n.format("ollama-chat.notifications.conversationCleared", {count: messageCount}));
  }

  /**
   * Sauvegarde la conversation courante
   */
  async saveConversation(args) {
    // Vérification des arguments
    if (args.length === 0) {
      ui.notifications.warn(game.i18n.localize("ollama-chat.notifications.saveUsageWarn"));
      return;
    }
    
    const conversationName = args[0];
    const description = args.slice(1).join(' ') || 'Conversation sauvegardée';
    
    // Vérification que la conversation n'est pas vide
    if (this.currentConversation.length === 0) {
      ui.notifications.warn(game.i18n.localize("ollama-chat.notifications.emptyConversationWarn"));
      return;
    }
    
    // Vérification du nom (pas de caractères spéciaux)
    if (!/^[a-zA-Z0-9_-]+$/.test(conversationName)) {
      ui.notifications.error(game.i18n.localize("ollama-chat.notifications.invalidNameError"));
      return;
    }
    
    try {
      // Sauvegarde de la conversation
      const conversationData = {
        name: conversationName,
        description: description,
        messages: [...this.currentConversation],
        model: this.currentModel,
        timestamp: new Date().toISOString(),
        userId: game.user.id
      };
      
      this.savedConversations.set(conversationName, conversationData);
      
      // Sauvegarde dans les paramètres du client pour persistance
      const allSaved = Object.fromEntries(this.savedConversations);
      await game.settings.set("ollama-chat", "savedConversations", allSaved);
      
      await ChatMessage.create({
        user: game.user.id,
        speaker: {
          alias: game.i18n.localize("ollama-chat.ui.conversationSaved")
        },
        content: `<div class="ollama-info">
          <strong>${game.i18n.localize("ollama-chat.ui.nameLabel")}</strong> ${conversationName}<br>
          <strong>${game.i18n.localize("ollama-chat.ui.descriptionLabel")}</strong> ${description}<br>
          <strong>${game.i18n.localize("ollama-chat.ui.messagesLabel")}</strong> ${this.currentConversation.length}<br>
          <strong>${game.i18n.localize("ollama-chat.ui.modelLabel")}</strong> ${this.currentModel}
        </div>`,
        type: CONST.CHAT_MESSAGE_TYPES.OTHER
      });
      
      ui.notifications.info(game.i18n.format("ollama-chat.notifications.conversationSaved", {name: conversationName}));
      
    } catch (error) {
      console.error("Ollama Chat | Erreur sauvegarde:", error);
      ui.notifications.error(game.i18n.format("ollama-chat.notifications.saveError", {error: error.message}));
    }
  }

  /**
   * Gère les commandes de conversation
   */
  async handleConversationCommand(args) {
    if (args.length === 0) {
      ui.notifications.warn(game.i18n.localize("ollama-chat.notifications.convUsage"));
      ui.notifications.info(game.i18n.localize("ollama-chat.notifications.convAvailable"));
      return;
    }

    const subCommand = args[0].toLowerCase();
    const subArgs = args.slice(1);

    switch (subCommand) {
      case 'save':
        await this.saveConversation(subArgs);
        break;
      case 'load':
        await this.loadConversation(subArgs);
        break;
      case 'list':
        await this.listSavedConversations();
        break;
      case 'print':
        await this.printConversation(subArgs);
        break;
      case 'on':
        this.toggleConversationMode(true);
        break;
      case 'off':
        this.toggleConversationMode(false);
        break;
      case 'status':
        this.showConversationStatus();
        break;
      case 'help':
        this.showConversationHelp();
        break;
      default:
        ui.notifications.error(game.i18n.format("ollama-chat.notifications.unknownConvCommand", {command: subCommand}));
        ui.notifications.info(game.i18n.localize("ollama-chat.notifications.convAvailable"));
    }
  }

  /**
   * Active ou désactive le mode conversation
   */
  toggleConversationMode(enabled) {
    this.conversationEnabled = enabled;
    
    const status = enabled ? 'activé' : 'désactivé';
    const icon = enabled ? '✅' : '❌';
    const action = enabled ? 'Les messages suivants maintiendront le contexte' : 'Les messages suivants seront indépendants';
    
    ChatMessage.create({
      user: game.user.id,
      speaker: {
        alias: `${icon} Mode Conversation ${status}`
      },
      content: `<div class="ollama-info">
        <strong>Mode conversation:</strong> ${status}<br>
        <strong>Action:</strong> ${action}<br>
        ${enabled ? '' : '<em>⚠️ L\'historique actuel est préservé mais ne sera plus utilisé</em>'}
      </div>`,
      type: CONST.CHAT_MESSAGE_TYPES.OTHER
    });

    if (!enabled) {
      // Optionnel : demander si on veut sauvegarder la conversation actuelle
      if (this.currentConversation.length > 0) {
        ui.notifications.info("💡 Astuce: utilisez '/ia -conv save [nom]' pour sauvegarder la conversation actuelle avant de continuer");
      }
    }
  }

  /**
   * Affiche l'état actuel de la conversation
   */
  showConversationStatus() {
    const status = this.conversationEnabled ? 'Activé ✅' : 'Désactivé ❌';
    const messageCount = this.currentConversation.length;
    const summaryLength = this.conversationSummary.length;
    
    ChatMessage.create({
      user: game.user.id,
      speaker: {
        alias: '📊 État Conversation'
      },
      content: `<div class="ollama-info" style="font-size: 12px;">
        <strong>Mode conversation:</strong> ${status}<br>
        <strong>Messages en mémoire:</strong> ${messageCount}<br>
        <strong>Résumé stocké:</strong> ${summaryLength > 0 ? `${summaryLength} caractères` : 'Aucun'}<br>
        <strong>Limite messages récents:</strong> ${this.maxRecentMessages}<br>
        <strong>Intervalle de résumé:</strong> ${this.summaryInterval} messages<br>
        <br>
        <strong>Commandes disponibles:</strong><br>
        • <code>/ia -conv on</code> - Activer le mode conversation<br>
        • <code>/ia -conv off</code> - Désactiver le mode conversation<br>
        • <code>/ia -conv status</code> - Afficher cet état<br>
        • <code>/ia -conv save [nom]</code> - Sauvegarder la conversation<br>
        • <code>/ia -conv list</code> - Lister les conversations sauvées
      </div>`,
      type: CONST.CHAT_MESSAGE_TYPES.OTHER
    });
  }

  /**
   * Affiche l'aide pour les commandes de conversation
   */
  showConversationHelp() {
    ChatMessage.create({
      user: game.user.id,
      speaker: {
        alias: game.i18n.localize("ollama-chat.conversationHelp.title")
      },
      content: `<div class="ollama-help" style="font-size: 12px;">
        <h4>${game.i18n.localize("ollama-chat.conversationHelp.whatIsIt")}</h4>
        <p>${game.i18n.localize("ollama-chat.conversationHelp.explanation")}</p>

        <h4>${game.i18n.localize("ollama-chat.conversationHelp.whyUseIt")}</h4>
        <p>${game.i18n.localize("ollama-chat.conversationHelp.benefits")}</p>

        <h4>${game.i18n.localize("ollama-chat.conversationHelp.commands")}</h4>
        <strong>${game.i18n.localize("ollama-chat.conversationHelp.modeControl")}</strong><br>
        • <code>/ia -conv on</code> - ${game.i18n.localize("ollama-chat.conversationHelp.cmdOn")}<br>
        • <code>/ia -conv off</code> - ${game.i18n.localize("ollama-chat.conversationHelp.cmdOff")}<br>
        • <code>/ia -conv status</code> - ${game.i18n.localize("ollama-chat.conversationHelp.cmdStatus")}<br>
        <br>
        <strong>${game.i18n.localize("ollama-chat.conversationHelp.management")}</strong><br>
        • <code>/ia -conv save [nom] [description]</code> - ${game.i18n.localize("ollama-chat.conversationHelp.cmdSave")}<br>
        • <code>/ia -conv load [nom]</code> - ${game.i18n.localize("ollama-chat.conversationHelp.cmdLoad")}<br>
        • <code>/ia -conv list</code> - ${game.i18n.localize("ollama-chat.conversationHelp.cmdList")}<br>
        • <code>/ia -conv print [nom]</code> - ${game.i18n.localize("ollama-chat.conversationHelp.cmdPrint")}<br>
        • <code>/ia -clear</code> - ${game.i18n.localize("ollama-chat.conversationHelp.cmdClear")}<br>
        <br>
        <strong>${game.i18n.localize("ollama-chat.conversationHelp.examples")}</strong><br>
        ${game.i18n.localize("ollama-chat.conversationHelp.exampleText")}
      </div>`,
      type: CONST.CHAT_MESSAGE_TYPES.OTHER
    });
  }

  /**
   * Affiche une conversation complète
   */
  async printConversation(args) {
    let conversationData;
    let isCurrentConversation = false;
    
    if (args.length === 0) {
      // Afficher la conversation courante
      if (this.currentConversation.length === 0) {
        ui.notifications.warn(game.i18n.localize("ollama-chat.notifications.noCurrentConversation"));
        await this.listSavedConversations();
        return;
      }
      
      // Créer un objet de données pour la conversation courante
      conversationData = {
        name: game.i18n.localize("ollama-chat.ui.currentConversationTitle"),
        description: game.i18n.localize("ollama-chat.ui.currentSessionDescription"),
        messages: this.currentConversation,
        model: this.currentModel,
        timestamp: new Date().toISOString(),
        userId: game.user.id
      };
      isCurrentConversation = true;
      
    } else {
      // Afficher une conversation sauvegardée
      const conversationName = args[0];
      
      if (!this.savedConversations.has(conversationName)) {
        ui.notifications.error(game.i18n.format("ollama-chat.notifications.conversationNotFound", {name: conversationName}));
        await this.listSavedConversations();
        return;
      }
      
      conversationData = this.savedConversations.get(conversationName);
    }
    
    try {
      
      // Créer un message d'en-tête
      await ChatMessage.create({
        user: game.user.id,
        speaker: {
          alias: game.i18n.localize("ollama-chat.ui.conversationPrint")
        },
        content: `<div class="ollama-info">
          <h4>📂 ${conversationData.name}</h4>
          <strong>${game.i18n.localize("ollama-chat.ui.descriptionLabel")}</strong> ${conversationData.description}<br>
          <strong>${game.i18n.localize("ollama-chat.ui.messagesLabel")}</strong> ${conversationData.messages.length}<br>
          <strong>${game.i18n.localize("ollama-chat.ui.modelLabel")}</strong> ${conversationData.model}<br>
          <strong>${game.i18n.localize("ollama-chat.ui.savedOn")}</strong> ${new Date(conversationData.timestamp).toLocaleString()}
          <hr>
        </div>`,
        type: CONST.CHAT_MESSAGE_TYPES.OTHER
      });
      
      // Afficher tous les messages de la conversation
      for (let i = 0; i < conversationData.messages.length; i++) {
        const msg = conversationData.messages[i];
        
        if (msg.role === 'user') {
          await ChatMessage.create({
            user: game.user.id,
            speaker: {
              alias: game.i18n.localize("ollama-chat.ui.youSpeaker")
            },
            content: `<div class="ollama-response">
              <strong>${game.i18n.localize("ollama-chat.ui.yourMessage")}</strong><br>
              ${msg.content}
            </div>`,
            type: CONST.CHAT_MESSAGE_TYPES.OTHER
          });
        } else if (msg.role === 'assistant') {
          await ChatMessage.create({
            user: game.user.id,
            speaker: {
              alias: game.i18n.format("ollama-chat.ui.ollamaResponse", {model: conversationData.model})
            },
            content: `<div class="ollama-response">
              <strong>${game.i18n.localize("ollama-chat.ui.aiResponse")}</strong><br>
              ${msg.content.replace(/\n/g, '<br>')}
            </div>`,
            type: CONST.CHAT_MESSAGE_TYPES.OTHER
          });
        }
      }
      
      // Message de fin
      await ChatMessage.create({
        user: game.user.id,
        speaker: {
          alias: game.i18n.localize("ollama-chat.ui.conversationEnd")
        },
        content: `<div class="ollama-info">
          <em>${game.i18n.format("ollama-chat.ui.printEndMessage", {name: conversationData.name, count: conversationData.messages.length})}</em>
        </div>`,
        type: CONST.CHAT_MESSAGE_TYPES.OTHER
      });
      
      if (isCurrentConversation) {
        ui.notifications.info(game.i18n.format("ollama-chat.notifications.currentConversationDisplayed", {count: conversationData.messages.length}));
      } else {
        ui.notifications.info(game.i18n.format("ollama-chat.notifications.conversationDisplayed", {name: conversationData.name}));
      }
      
    } catch (error) {
      console.error("Ollama Chat | Erreur affichage:", error);
      ui.notifications.error(game.i18n.format("ollama-chat.notifications.printError", {error: error.message}));
    }
  }

  /**
   * Définit une variable de session
   */
  async setSessionVariable(args) {
    if (args.length === 0) {
      // Afficher toutes les variables si aucun argument
      await this.showSessionVariables();
      return;
    }
    
    if (args.length === 1) {
      ui.notifications.warn(game.i18n.localize("ollama-chat.notifications.setUsageWarn"));
      ui.notifications.info(game.i18n.format("ollama-chat.notifications.availableVariables", {variables: "temperature, top_k, top_p, repeat_penalty, seed, num_predict, num_ctx, model"}));
      return;
    }
    
    const variable = args[0].toLowerCase();
    const value = args[1];
    
    // Cas spécial pour le modèle
    if (variable === 'model') {
      const previousModel = this.currentModel;
      this.currentModel = value;
      
      await ChatMessage.create({
        user: game.user.id,
        speaker: {
          alias: "🔄 Modèle changé"
        },
        content: `<div class="ollama-info">
          <strong>Modèle:</strong> ${previousModel} → ${value}
        </div>`,
        type: CONST.CHAT_MESSAGE_TYPES.OTHER
      });
      
      ui.notifications.info(game.i18n.format("ollama-chat.notifications.modelChanged", {model: value}));
      return;
    }
    
    // Vérifier que la variable existe
    if (!(variable in this.sessionVariables)) {
      ui.notifications.error(game.i18n.format("ollama-chat.notifications.unknownVariable", {variable: variable}));
      const allVars = Object.keys(this.sessionVariables).join(', ') + ', model';
      ui.notifications.info(game.i18n.format("ollama-chat.notifications.availableVariables", {variables: allVars}));
      return;
    }
    
    try {
      // Convertir la valeur selon le type attendu
      let convertedValue;
      if (variable === 'seed' || variable === 'num_predict' || variable === 'num_ctx' || variable === 'top_k') {
        convertedValue = parseInt(value);
        if (isNaN(convertedValue)) {
          throw new Error("Valeur entière requise");
        }
      } else {
        convertedValue = parseFloat(value);
        if (isNaN(convertedValue)) {
          throw new Error("Valeur numérique requise");
        }
      }
      
      // Valider les plages de valeurs
      if (variable === 'temperature' && (convertedValue < 0 || convertedValue > 2)) {
        throw new Error("Temperature doit être entre 0 et 2");
      }
      if ((variable === 'top_p') && (convertedValue < 0 || convertedValue > 1)) {
        throw new Error("top_p doit être entre 0 et 1");
      }
      
      this.sessionVariables[variable] = convertedValue;
      
      await ChatMessage.create({
        user: game.user.id,
        speaker: {
          alias: "⚙️ Variable définie"
        },
        content: `<div class="ollama-info">
          <strong>${variable}</strong> = ${convertedValue}
        </div>`,
        type: CONST.CHAT_MESSAGE_TYPES.OTHER
      });
      
      ui.notifications.info(game.i18n.format("ollama-chat.notifications.variableSet", {variable: variable, value: convertedValue}));
      
    } catch (error) {
      ui.notifications.error(game.i18n.format("ollama-chat.notifications.variableError", {error: error.message}));
    }
  }

  /**
   * Affiche toutes les variables de session
   */
  async showSessionVariables() {
    const variablesList = Object.entries(this.sessionVariables)
      .map(([key, value]) => `<strong>${key}:</strong> ${value}`)
      .join('<br>');
    
    await ChatMessage.create({
      user: game.user.id,
      speaker: {
        alias: "⚙️ Variables de session"
      },
      content: `<div class="ollama-info">
        <h4>Variables de session actuelles:</h4>
        ${variablesList}
      </div>`,
      type: CONST.CHAT_MESSAGE_TYPES.OTHER
    });
  }

  /**
   * Charge une conversation sauvegardée
   */
  async loadConversation(args) {
    if (args.length === 0) {
      // Afficher la liste des conversations sauvegardées
      await this.listSavedConversations();
      return;
    }
    
    const conversationName = args[0];
    
    if (!this.savedConversations.has(conversationName)) {
      ui.notifications.error(game.i18n.format("ollama-chat.notifications.conversationNotFound", {name: conversationName}));
      await this.listSavedConversations();
      return;
    }
    
    try {
      const conversationData = this.savedConversations.get(conversationName);
      
      // Sauvegarder la conversation actuelle si elle n'est pas vide
      if (this.currentConversation.length > 0) {
        ui.notifications.warn(game.i18n.localize("ollama-chat.notifications.conversationReplaced"));
      }
      
      // Charger la conversation
      this.currentConversation = [...conversationData.messages];
      
      // Changer le modèle si différent
      const previousModel = this.currentModel;
      if (conversationData.model && conversationData.model !== this.currentModel) {
        this.currentModel = conversationData.model;
        ui.notifications.info(game.i18n.format("ollama-chat.notifications.modelSwitched", {from: previousModel, to: this.currentModel}));
      }
      
      await ChatMessage.create({
        user: game.user.id,
        speaker: {
          alias: "📂 Conversation chargée"
        },
        content: `<div class="ollama-info">
          <strong>${game.i18n.localize("ollama-chat.ui.nameLabel")}</strong> ${conversationData.name}<br>
          <strong>${game.i18n.localize("ollama-chat.ui.descriptionLabel")}</strong> ${conversationData.description}<br>
          <strong>${game.i18n.localize("ollama-chat.ui.messagesLabel")}</strong> ${conversationData.messages.length}<br>
          <strong>${game.i18n.localize("ollama-chat.ui.modelLabel")}</strong> ${conversationData.model}<br>
          <strong>Sauvegardée:</strong> ${new Date(conversationData.timestamp).toLocaleString()}
        </div>`,
        type: CONST.CHAT_MESSAGE_TYPES.OTHER
      });
      
      ui.notifications.info(game.i18n.format("ollama-chat.notifications.conversationLoaded", {name: conversationName, count: conversationData.messages.length}));
      
    } catch (error) {
      console.error("Ollama Chat | Erreur chargement:", error);
      ui.notifications.error(game.i18n.format("ollama-chat.notifications.loadError", {error: error.message}));
    }
  }

  /**
   * Liste les conversations sauvegardées
   */
  async listSavedConversations() {
    if (this.savedConversations.size === 0) {
      ui.notifications.info(game.i18n.localize("ollama-chat.notifications.noSavedConversations"));
      return;
    }
    
    const conversationsList = Array.from(this.savedConversations.values())
      .map(conv => `<strong>${conv.name}:</strong> ${conv.description} <em>(${conv.messages.length} messages, ${conv.model})</em>`)
      .join('<br>');
    
    await ChatMessage.create({
      user: game.user.id,
      speaker: {
        alias: "📚 Conversations sauvegardées"
      },
      content: `<div class="ollama-info">
        ${conversationsList}
        <br><br><em>Usage: /ia -load [nom]</em>
      </div>`,
      type: CONST.CHAT_MESSAGE_TYPES.OTHER
    });
  }

  /**
   * Affiche les informations de debug avec tests de connectivité
   */
  async showDebugInfo() {
    const isUsingProxyUrl = this.baseUrl.includes(':3100') || this.baseUrl.includes(':8080') || !this.baseUrl.includes(':11434');
    
    // Afficher d'abord les infos de base
    await ChatMessage.create({
      user: game.user.id,
      speaker: {
        alias: game.i18n.localize('ollama-chat.debug.connectivityTest')
      },
      content: `<div class="ollama-info" style="font-size: 12px;">
        <h4>🔧 Debug - ${this.apiProviders[this.aiProvider].name}</h4>
        <strong>🤖 Fournisseur IA:</strong> ${this.apiProviders[this.aiProvider].name} (${this.aiProvider})<br>
        <strong>🔗 Méthode de connexion:</strong> ${this.getConnectionMethod()}<br>
        <strong>🌐 URL de base:</strong> ${this.baseUrl}<br>
        ${this.getEffectiveApiUrl() !== this.baseUrl ? `<strong>📡 URL API effective:</strong> ${this.getEffectiveApiUrl()}<br>` : ''}
        ${this.apiKey ? `<strong>🔑 Clé API:</strong> ****${this.apiKey.slice(-4)} (${this.apiKey.length} caractères)<br>` : '<strong>🔓 Clé API:</strong> Non configurée<br>'}
        <strong>📋 Endpoint Chat:</strong> ${this.getChatEndpoint()}<br>
        <strong>📋 Endpoint Modèles:</strong> ${this.getModelsEndpoint()}<br>
        <strong>${game.i18n.localize("ollama-chat.debug.currentModel")}</strong> ${this.currentModel}<br>
        <strong>${game.i18n.localize("ollama-chat.debug.conversationMessages")}</strong> ${this.currentConversation.length}<br>
        <em>${game.i18n.localize('ollama-chat.debug.connectivityTest')}</em>
      </div>`,
      type: CONST.CHAT_MESSAGE_TYPES.OTHER
    });

    // Tests de connectivité
    const testResults = await this.performConnectivityTests();
    
    const notificationStatus = this.showSendingNotif ? 
      game.i18n.localize("ollama-chat.debug.enabled") : 
      game.i18n.localize("ollama-chat.debug.disabled");
    
    const debugText = `
      <div class="ollama-info" style="font-size: 12px;">
        <h4>${game.i18n.localize('ollama-chat.debug.connectivityResults')}</h4>
        <strong>${game.i18n.localize('ollama-chat.debug.detectedConfig')}</strong><br>
        ${this.getDetailedConnectionInfo()}<br><br>
        
        <strong>${game.i18n.localize('ollama-chat.debug.connectivityTests')}</strong><br>
        ${testResults.providerStatus}<br>
        ${testResults.apiStatus}<br><br>
        
        <strong>${game.i18n.localize('ollama-chat.debug.recommendation')}</strong><br>
        ${testResults.recommendation}<br><br>
        
        <strong>${game.i18n.localize('ollama-chat.debug.otherInfo')}</strong><br>
        <strong>${game.i18n.localize("ollama-chat.debug.notifications")}</strong> ${notificationStatus}<br>
        <strong>${game.i18n.localize('ollama-chat.debug.sessionVariables')}</strong> ${Object.keys(this.sessionVariables).length} ${game.i18n.localize('ollama-chat.debug.defined')}
      </div>
    `;

    ChatMessage.create({
      user: game.user.id,
      speaker: {
        alias: testResults.overallStatus
      },
      content: debugText,
      type: CONST.CHAT_MESSAGE_TYPES.OTHER
    });
  }

  /**
   * Effectue des tests de connectivité selon le fournisseur configuré
   */
  async performConnectivityTests() {
    const results = {
      providerStatus: '',
      apiStatus: '',
      recommendation: '',
      overallStatus: ''
    };

    const providerConfig = this.getCurrentProviderConfig();
    
    if (this.aiProvider === 'ollama') {
      return await this.performOllamaConnectivityTests();
    } else {
      return await this.performExternalApiConnectivityTests();
    }
  }

  /**
   * Tests de connectivité spécifiques à Ollama
   */
  async performOllamaConnectivityTests() {
    const results = {
      providerStatus: '',
      apiStatus: '',
      recommendation: '',
      overallStatus: ''
    };

    const isUsingProxyUrl = this.baseUrl.includes(':3100') || this.baseUrl.includes(':8080');
    
    console.log(`🔍 Ollama Debug | Configuration détectée:`, {
      baseUrl: this.baseUrl,
      isUsingProxy: isUsingProxyUrl,
      proxyPorts: ['3100', '8080'],
      connectionMethod: isUsingProxyUrl ? 'Via Proxy Python' : 'Direct Ollama'
    });
    
    if (isUsingProxyUrl) {
      // Configuration proxy détectée - Tester le proxy d'abord
      try {
        const proxyResponse = await fetch(`${this.baseUrl}/v1/models`, {
          method: 'GET',
          timeout: 5000
        });
        
        if (proxyResponse.ok) {
          results.providerStatus = game.i18n.localize('ollama-chat.debug.proxyAccessible');
          
          // Si proxy OK, tester Ollama VIA le proxy
          try {
            const ollamaViaProxy = await fetch(`${this.baseUrl}/api/version`, {
              method: 'GET',
              timeout: 5000
            });
            
            if (ollamaViaProxy.ok) {
              results.apiStatus = game.i18n.localize('ollama-chat.debug.ollamaViaProxy');
              results.recommendation = game.i18n.localize('ollama-chat.debug.optimalConfig');
              results.overallStatus = '✅ Debug - Système opérationnel';
            } else {
              results.apiStatus = game.i18n.format('ollama-chat.debug.ollamaErrorViaProxy', {status: ollamaViaProxy.status});
              results.recommendation = game.i18n.localize('ollama-chat.debug.ollamaIssue');
              results.overallStatus = '⚠️ Debug - Problème Ollama';
            }
          } catch (error) {
            results.apiStatus = game.i18n.localize('ollama-chat.debug.ollamaNotViaProxy');
            results.recommendation = game.i18n.localize('ollama-chat.debug.launchOllamaLocal');
            results.overallStatus = '❌ Debug - Ollama manquant';
          }
          
        } else {
          results.providerStatus = game.i18n.format('ollama-chat.debug.proxyError', {status: proxyResponse.status});
          results.apiStatus = game.i18n.format('ollama-chat.debug.ollamaNotTested', {reason: game.i18n.localize('ollama-chat.debug.proxyDefective')});
          results.recommendation = game.i18n.localize('ollama-chat.debug.proxyIssueRestart');
          results.overallStatus = '⚠️ Debug - Proxy défaillant';
        }
        
      } catch (error) {
        results.providerStatus = game.i18n.localize('ollama-chat.debug.proxyNotAccessible');
        results.apiStatus = game.i18n.format('ollama-chat.debug.ollamaNotTested', {reason: game.i18n.localize('ollama-chat.debug.proxyAbsent')});
        results.recommendation = game.i18n.localize('ollama-chat.debug.launchProxyLocal');
        results.overallStatus = '❌ Debug - Proxy manquant';
      }
      
    } else {
      // Configuration directe (pas recommandée)
      results.providerStatus = game.i18n.localize('ollama-chat.debug.proxyNotConfigured');
      
      try {
        // Test direct vers l'URL configurée (probablement localhost:11434)
        const directResponse = await fetch(`${this.baseUrl}/api/version`, {
          method: 'GET',
          timeout: 5000
        });
        
        if (directResponse.ok) {
          results.apiStatus = game.i18n.localize('ollama-chat.debug.ollamaDirectOk');
          results.recommendation = game.i18n.localize('ollama-chat.debug.workingButProxy');
          results.overallStatus = '⚠️ Debug - Direct Ollama';
        } else {
          results.apiStatus = game.i18n.format('ollama-chat.debug.ollamaDirectError', {status: directResponse.status});
          results.recommendation = game.i18n.localize('ollama-chat.debug.ollamaIssue');
          results.overallStatus = '❌ Debug - Problème Ollama';
        }
        
      } catch (error) {
        results.apiStatus = game.i18n.localize('ollama-chat.debug.ollamaNotAccessible');
        results.recommendation = game.i18n.localize('ollama-chat.debug.launchOllamaAndProxy');
        results.overallStatus = '❌ Debug - Ollama manquant';
      }
    }

    return results;
  }

  /**
   * Tests de connectivité pour les API externes (OpenAI, Claude, Mistral, etc.)
   */
  async performExternalApiConnectivityTests() {
    const results = {
      providerStatus: '',
      apiStatus: '',
      recommendation: '',
      overallStatus: ''
    };

    const providerConfig = this.getCurrentProviderConfig();
    
    // Phase 1: Vérification de la configuration
    console.log(`🔍 AI Debug | Configuration ${providerConfig.name}:`, {
      provider: this.aiProvider,
      baseUrl: providerConfig.baseUrl,
      requiresKey: providerConfig.requiresApiKey,
      hasKey: !!this.apiKey,
      keyLength: this.apiKey?.length || 0
    });

    if (!this.apiKey && providerConfig.requiresApiKey) {
      results.providerStatus = '❌ Configuration incomplète';
      results.apiStatus = `❓ ${providerConfig.name}: Clé API manquante`;
      results.recommendation = `Obtenez votre clé API sur ${this.getProviderWebsite()} et configurez-la dans les paramètres`;
      results.overallStatus = '❌ Debug - Configuration requise';
      return results;
    }

    results.providerStatus = `✅ ${providerConfig.name} configuré ${this.apiKey ? '(clé API présente)' : '(pas de clé requise)'}`;

    // Phase 2: Test de connectivité
    try {
      const headers = this.getApiHeaders();
      const testUrl = `${providerConfig.baseUrl}${providerConfig.modelsEndpoint}`;
      
      console.log(`🌐 AI Debug | Test connectivité ${this.aiProvider}:`, {
        url: testUrl,
        headers: Object.keys(headers),
        method: 'GET'
      });
      
      const testResponse = await fetch(testUrl, {
        method: 'GET',
        headers: headers,
        timeout: 15000
      });

      console.log(`📡 AI Debug | Réponse ${this.aiProvider}:`, {
        status: testResponse.status,
        statusText: testResponse.statusText,
        headers: Object.fromEntries(testResponse.headers.entries())
      });

      if (testResponse.ok) {
        // Essayer de lire le contenu pour vérifier la validité
        try {
          const data = await testResponse.json();
          const modelCount = data.data?.length || 0;
          results.apiStatus = `✅ ${providerConfig.name} accessible (${modelCount} modèles détectés)`;
          results.recommendation = '✅ Configuration optimale: connexion établie et authentifiée';
          results.overallStatus = `✅ Debug - ${providerConfig.name} opérationnel`;
        } catch (parseError) {
          results.apiStatus = `⚠️ ${providerConfig.name} accessible mais réponse non standard`;
          results.recommendation = 'API accessible mais format de réponse inattendu';
          results.overallStatus = `⚠️ Debug - ${providerConfig.name} partiellement compatible`;
        }
      } else {
        let errorDetail = '';
        try {
          const errorText = await testResponse.text();
          errorDetail = errorText.substring(0, 200);
        } catch (e) {
          errorDetail = 'Impossible de lire le détail de l\'erreur';
        }

        results.apiStatus = `❌ Erreur ${testResponse.status}: ${testResponse.statusText}`;
        results.recommendation = this.getRecommendationForError(testResponse.status);
        results.overallStatus = `❌ Debug - Erreur ${providerConfig.name} (${testResponse.status})`;
        
        console.error(`❌ AI Debug | Erreur ${this.aiProvider}:`, {
          status: testResponse.status,
          statusText: testResponse.statusText,
          errorDetail: errorDetail
        });
      }

    } catch (error) {
      results.apiStatus = `❌ ${providerConfig.name}: Connexion impossible`;
      results.recommendation = 'Vérifiez votre connexion internet et l\'URL de l\'API';
      results.overallStatus = `❌ Debug - ${providerConfig.name} inaccessible`;
      
      console.error(`💥 AI Debug | Erreur connexion ${this.aiProvider}:`, {
        error: error.message,
        name: error.name,
        stack: error.stack?.substring(0, 300)
      });
    }

    return results;
  }

  /**
   * Obtient l'URL du site web du fournisseur pour l'obtention de clé API
   */
  getProviderWebsite() {
    switch (this.aiProvider) {
      case 'openai': return 'https://platform.openai.com/api-keys';
      case 'anthropic': return 'https://console.anthropic.com/';
      case 'mistral': return 'https://console.mistral.ai/';
      default: return 'le site du fournisseur';
    }
  }

  /**
   * Obtient une recommandation basée sur le code d'erreur HTTP
   */
  getRecommendationForError(statusCode) {
    switch (statusCode) {
      case 401:
        return 'Erreur d\'authentification: vérifiez votre clé API';
      case 403:
        return 'Accès refusé: votre clé API n\'a peut-être pas les permissions nécessaires';
      case 404:
        return 'Endpoint non trouvé: vérifiez l\'URL de l\'API';
      case 429:
        return 'Limite de débit atteinte: attendez avant de réessayer';
      case 500:
      case 502:
      case 503:
        return 'Erreur serveur côté fournisseur: réessayez plus tard';
      default:
        return 'Erreur inconnue: consultez la documentation du fournisseur';
    }
  }
}

// Instance globale
let ollamaChat;

// Hooks FoundryVTT v13
Hooks.once('init', () => {
  ollamaChat = new OllamaChat();
  ollamaChat.init();
});

Hooks.once('ready', async () => {
  ui.notifications.info(game.i18n.localize("ollama-chat.notifications.moduleReady"));
  console.log("Ollama Chat | Module prêt");
  
  // Afficher le statut du module au démarrage
  setTimeout(async () => {
    await ollamaChat.showStartupStatus();
  }, 2000);
  
  // Afficher l'aide à l'initialisation
  setTimeout(() => {
    ollamaChat.showHelp();
  }, 1000);
});

// Hook pour intercepter les messages chat (FoundryVTT v13)
Hooks.on('chatMessage', (chatLog, message, _chatData) => {
  // Support de /ia et /ai
  const isIaCommand = message.startsWith('/ia');
  const isAiCommand = message.startsWith('/ai');

  if (!isIaCommand && !isAiCommand) return true;

  const content = message.slice(3).trim();
  if (!content) {
    ui.notifications.warn(game.i18n.localize("ollama-chat.notifications.specifyMessage"));
    return false;
  }

  const args = content.split(' ');
  const firstArg = args[0];

  // Gestion asynchrone des commandes
  (async () => {
    try {
      // Commandes avec ":" (Ollama directes)
      if (firstArg.startsWith(':')) {
        const command = firstArg.slice(1);
        const params = args.slice(1);
        await ollamaChat.handleColonCommand(command, params);
      }
      // Commandes avec "-" (module)
      else if (firstArg.startsWith('-')) {
        const command = firstArg.slice(1);
        switch (command) {
          case 'list':
            await ollamaChat.listModels();
            break;
          case 'help':
            ollamaChat.showHelp();
            break;
          case 'debug':
            ollamaChat.showDebugInfo();
            break;
          case 'clear':
            ollamaChat.clearConversation();
            break;
          case 'conv':
            const convArgs = args.slice(1);
            await ollamaChat.handleConversationCommand(convArgs);
            break;
          case 'set':
            const setArgs = args.slice(1);
            await ollamaChat.setSessionVariable(setArgs);
            break;
          default:
            ui.notifications.error(game.i18n.format("ollama-chat.notifications.unknownCommand", {command: command}));
            ollamaChat.showHelp();
        }
      }
      // Sinon, c'est un message pour l'IA
      else {
        await ollamaChat.sendToAI(content);
      }
    } catch (error) {
      console.error("Ollama Chat | Erreur:", error);
      ui.notifications.error(game.i18n.format("ollama-chat.notifications.generalError", {error: error.message}));
    }
  })();

  return false; // Empêche l'affichage du message original
});