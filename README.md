# Multi-AI Chat Integration for FoundryVTT

![FoundryVTT](https://img.shields.io/badge/FoundryVTT-13%2B-green)
![Version](https://img.shields.io/badge/Version-1.0.0-blue)
![License](https://img.shields.io/badge/License-MIT-yellow)

*[English](#english) | [Français](#français)*

---

<a name="english"></a>
## 🇬🇧 English

### ⚠️ Important Disclaimer

This module was created with the primary goal of enabling **GPU and NPU owners to use Ollama locally**. Unfortunately, direct browser-to-Ollama communication is not possible without a proxy due to CORS restrictions. To solve this, I provide a **Python proxy** (`ollama-proxy.py`) in the `proxy/` directory that must be downloaded and run locally. Python was chosen for its widespread availability and ease of use.

I have also added support for **external AI APIs** (OpenAI, Anthropic, Mistral AI, and others), which are generally **paid services**. Please note that I have **not personally tested these external APIs** due to cost constraints. **Use them at your own risk!**

The core focus and testing has been on **Ollama (local)**, which remains free, private, and fully functional.

### What is Multi-AI Chat Integration?

**Multi-AI Chat Integration** is a powerful FoundryVTT v13+ module that brings the power of artificial intelligence directly into your tabletop RPG sessions. Chat with AI assistants, get instant rule clarifications, generate creative content, manage NPCs, and enhance your game master experience with intelligent automation—all from the FoundryVTT chat interface.

This module supports multiple AI providers, allowing you to choose between local AI models (via Ollama) or cloud-based services (OpenAI, Claude, Mistral), giving you complete flexibility and control over your AI integration.

### ✨ Key Features

#### 🤖 **Multi-Provider AI Support**
- **Ollama (Local)** - Run AI models locally on your machine (Llama, Mistral, CodeLlama, etc.)
- **OpenAI (ChatGPT)** - Access GPT-3.5, GPT-4, GPT-4o via official API
- **Anthropic (Claude)** - Use Claude 3 Sonnet, Opus, and Haiku models
- **Mistral AI** - Connect to Mistral Large, Medium, and Small models
- **Custom APIs** - Configure any OpenAI-compatible endpoint

#### 💬 **Advanced Conversation Management**
- **Context Preservation** - Enable/disable conversation mode to maintain context across messages
- **Save & Load Conversations** - Store important discussions and reload them later with full context
- **Conversation Toggle** - Easily switch between contextual and isolated messages (`/ia -conv on/off`)
- **Conversation Status** - Track message count, context size, and conversation state
- **Print Conversations** - Display saved or current conversations in chat

#### 🎮 **Intuitive Chat Commands**
- **Dual Command Support** - Use `/ia` or `/ai` (both work identically)
- **Smart Command Parsing** - Automatic routing of general commands (`-`), conversation commands (`-conv`), and Ollama-specific commands (`:`)
- **Session Variables** - Fine-tune AI behavior with adjustable parameters (temperature, top_k, top_p, etc.)
- **Model Switching** - Change AI models on-the-fly without restarting

#### 🛠️ **Developer-Friendly**
- **JavaScript API** - Expose `game.ollamaChat` for other modules to integrate AI functionality
- **Event System** - Hook into AI responses and state changes
- **Multi-language** - Full French and English localization (easily extensible)

#### 🔍 **Advanced Diagnostics & Debugging**
- **Startup Status Display** - View module health and connectivity on world load
- **Real-time Connectivity Testing** - Automatically test API endpoints and detect issues
- **Debug Mode** - Detailed connection info, provider status, and troubleshooting recommendations
- **Smart Error Messages** - Context-aware error handling with actionable suggestions

### 📦 Installation

#### Prerequisites
- **FoundryVTT v13 or higher**
- **For Ollama users**: Ollama installed locally ([https://ollama.ai](https://ollama.ai))
- **For external APIs**: Valid API key from your chosen provider

#### Installation Methods

*Installation instructions will be provided here in a future update. The module is currently in development.*

**Planned installation methods:**
- Manifest URL installation (via FoundryVTT module browser)
- Manual installation from GitHub releases
- Development installation from source

### ⚙️ Quick Setup

#### Option 1: Ollama (Local AI - Free & Private)
1. **Install Ollama** on your machine: [https://ollama.ai](https://ollama.ai)
2. **Pull a model**: `ollama pull llama3.2` (or your preferred model)
3. **Start the Python proxy**: `python local_todo/ollama-proxy.py` (included with module)
4. **Configure in FoundryVTT**:
   - Open module settings
   - AI Provider: `Ollama (Local)`
   - Server URL: `http://localhost:3100`
   - Default Model: `llama3.2`

#### Option 2: OpenAI (ChatGPT)
1. **Get API key**: [https://platform.openai.com/api-keys](https://platform.openai.com/api-keys)
2. **Configure in FoundryVTT**:
   - AI Provider: `OpenAI (ChatGPT)`
   - API Key: Your OpenAI key
   - Default Model: `gpt-4` or `gpt-3.5-turbo`

#### Option 3: Anthropic (Claude)
1. **Get API key**: [https://console.anthropic.com/](https://console.anthropic.com/)
2. **Configure in FoundryVTT**:
   - AI Provider: `Anthropic (Claude)`
   - API Key: Your Anthropic key
   - Default Model: `claude-3-sonnet-20240229`

#### Option 4: Mistral AI
1. **Get API key**: [https://console.mistral.ai/](https://console.mistral.ai/)
2. **Configure in FoundryVTT**:
   - AI Provider: `Mistral AI`
   - API Key: Your Mistral key
   - Default Model: `mistral-large-latest`

### 🎮 Usage Guide

#### Basic AI Chat
```
/ia Hello, can you help me create a tavern encounter?
/ai What are the rules for grappling in D&D 5e?
```

#### List Available Models
```
/ia -list                    # Show models for current provider
```

#### Conversation Management
```
/ia -conv on                 # Enable conversation mode (context preserved)
/ia -conv off                # Disable conversation mode (isolated messages)
/ia -conv status             # Show conversation statistics
/ia -conv save mysession     # Save current conversation
/ia -conv load mysession     # Load a saved conversation
/ia -conv list               # List all saved conversations
/ia -conv print              # Display current conversation
/ia -conv print mysession    # Display a saved conversation
/ia -clear                   # Clear current conversation
```

#### Session Variables (Fine-tuning AI behavior)
```
/ia -set temperature 0.8     # Creativity control (0.0 = focused, 2.0 = creative)
/ia -set model gpt-4         # Change model
/ia -set top_p 0.9           # Nucleus sampling
/ia -set top_k 40            # Top-K sampling
/ia -set num_ctx 4096        # Context window size
/ia -set                     # Show all current variables
```

#### Ollama Direct Commands (Only when using Ollama provider)
```
/ia :pull llama3.2           # Download a model from Ollama registry
/ia :list                    # List all locally installed models
/ia :rm old_model            # Remove a local model
/ia :cp source dest          # Copy/rename a model
/ia :show llama3.2           # Display model information
/ia :ps                      # Show running processes
```

#### Debug & Help
```
/ia -debug                   # Full connectivity diagnostics
/ia -help                    # Show all commands
```

### 🔍 Troubleshooting

#### Ollama Issues
- **"Proxy not accessible"** → Start the Python proxy: `python local_todo/ollama-proxy.py`
- **"Ollama not accessible"** → Ensure Ollama is running: `ollama serve`
- **"Model not found"** → Pull the model: `/ia :pull model_name`

#### External API Issues
- **"Authentication failed"** → Verify your API key in module settings
- **"Rate limited"** → You've exceeded your API quota, wait or upgrade plan
- **"Model not available"** → Check model name and your account access level

#### General Issues
- **Commands not recognized** → Ensure module is enabled in world settings
- **No response from AI** → Run `/ia -debug` to check connectivity
- **Slow performance** → Disable conversation mode or reduce context size

### 📚 What Can You Do With This Module?

- **Rule Clarifications** - Ask the AI about game rules and mechanics
- **NPC Generation** - Create detailed NPCs with personalities and backstories
- **Plot Ideas** - Generate adventure hooks and story twists
- **Worldbuilding** - Get help creating locations, factions, and lore
- **Encounter Design** - Build balanced combat encounters
- **Dialogue Generation** - Create NPC dialogue on the fly
- **Rules Interpretation** - Get help understanding complex game mechanics
- **Session Summaries** - Maintain conversation context across your session

### 🛣️ Roadmap

See [TODO.md](TODO.md) for detailed development plans:

- 🧠 **Automatic Conversation Summarization** - AI-generated summaries of long conversations
- 🌐 **Web Access for Ollama** - Enable internet searches via proxy
- 📚 **Game System Modules** - Preloaded rule summaries for D&D 5e, Pathfinder, etc.
- 🎨 **Multi-modal Support** - Image generation and analysis
- 📊 **Usage Analytics** - Track AI usage and costs

---

<a name="français"></a>
## 🇫🇷 Français

### ⚠️ Avertissement Important

Ce module a été créé avec l'objectif principal de permettre aux **possesseurs de cartes graphiques (GPU) et NPU d'utiliser Ollama en local**. Malheureusement, la communication directe entre le navigateur et Ollama n'est pas possible sans proxy en raison des restrictions CORS. Pour résoudre ce problème, je fournis un **proxy Python** (`ollama-proxy.py`) dans le répertoire `proxy/` qui doit être téléchargé et exécuté localement. Python a été choisi pour sa disponibilité répandue et sa facilité d'utilisation.

J'ai également ajouté la prise en charge des **API IA externes** (OpenAI, Anthropic, Mistral AI, et autres), qui sont généralement des **services payants**. Veuillez noter que je n'ai **pas testé personnellement ces API externes** en raison de contraintes budgétaires. **Utilisez-les à vos risques et périls !**

Le focus principal et les tests ont porté sur **Ollama (local)**, qui reste gratuit, privé et pleinement fonctionnel.

### Qu'est-ce que Multi-AI Chat Integration ?

**Multi-AI Chat Integration** est un module puissant pour FoundryVTT v13+ qui apporte la puissance de l'intelligence artificielle directement dans vos parties de jeu de rôle sur table. Discutez avec des assistants IA, obtenez des clarifications de règles instantanées, générez du contenu créatif, gérez des PNJ et améliorez votre expérience de maître du jeu avec une automatisation intelligente—le tout depuis l'interface de chat de FoundryVTT.

Ce module prend en charge plusieurs fournisseurs d'IA, vous permettant de choisir entre des modèles IA locaux (via Ollama) ou des services cloud (OpenAI, Claude, Mistral), vous offrant une flexibilité et un contrôle complets sur votre intégration IA.

### ✨ Fonctionnalités Principales

#### 🤖 **Support Multi-Fournisseurs IA**
- **Ollama (Local)** - Exécutez des modèles IA localement sur votre machine (Llama, Mistral, CodeLlama, etc.)
- **OpenAI (ChatGPT)** - Accédez à GPT-3.5, GPT-4, GPT-4o via l'API officielle
- **Anthropic (Claude)** - Utilisez les modèles Claude 3 Sonnet, Opus et Haiku
- **Mistral AI** - Connectez-vous aux modèles Mistral Large, Medium et Small
- **APIs Personnalisées** - Configurez n'importe quel endpoint compatible OpenAI

#### 💬 **Gestion Avancée des Conversations**
- **Préservation du Contexte** - Activez/désactivez le mode conversation pour maintenir le contexte entre les messages
- **Sauvegarde & Chargement** - Stockez les discussions importantes et rechargez-les avec le contexte complet
- **Basculement de Conversation** - Passez facilement entre messages contextuels et isolés (`/ia -conv on/off`)
- **Statut de Conversation** - Suivez le nombre de messages, la taille du contexte et l'état de la conversation
- **Affichage de Conversations** - Affichez les conversations sauvegardées ou courantes dans le chat

#### 🎮 **Commandes de Chat Intuitives**
- **Support Double Commande** - Utilisez `/ia` ou `/ai` (les deux fonctionnent à l'identique)
- **Analyse Intelligente** - Routage automatique des commandes générales (`-`), commandes de conversation (`-conv`) et commandes Ollama spécifiques (`:`)
- **Variables de Session** - Ajustez le comportement de l'IA avec des paramètres configurables (temperature, top_k, top_p, etc.)
- **Changement de Modèle** - Changez de modèle IA à la volée sans redémarrage

#### 🛠️ **Orienté Développeur**
- **API JavaScript** - Expose `game.ollamaChat` pour que d'autres modules puissent intégrer la fonctionnalité IA
- **Système d'Événements** - Connectez-vous aux réponses IA et changements d'état
- **Multi-langue** - Localisation complète français et anglais (facilement extensible)

#### 🔍 **Diagnostics & Débogage Avancés**
- **Affichage de Statut au Démarrage** - Visualisez la santé du module et la connectivité au chargement du monde
- **Tests de Connectivité en Temps Réel** - Teste automatiquement les endpoints API et détecte les problèmes
- **Mode Debug** - Informations de connexion détaillées, statut du fournisseur et recommandations de dépannage
- **Messages d'Erreur Intelligents** - Gestion d'erreurs contextuelle avec suggestions d'actions

### 📦 Installation

#### Prérequis
- **FoundryVTT v13 ou supérieur**
- **Pour utilisateurs Ollama** : Ollama installé localement ([https://ollama.ai](https://ollama.ai))
- **Pour APIs externes** : Clé API valide de votre fournisseur choisi

#### Méthodes d'Installation

*Les instructions d'installation seront fournies ici dans une mise à jour future. Le module est actuellement en développement.*

**Méthodes d'installation prévues :**
- Installation par URL de manifeste (via le navigateur de modules FoundryVTT)
- Installation manuelle depuis les releases GitHub
- Installation de développement depuis les sources

### ⚙️ Configuration Rapide

#### Option 1 : Ollama (IA Locale - Gratuit & Privé)
1. **Installez Ollama** sur votre machine : [https://ollama.ai](https://ollama.ai)
2. **Téléchargez un modèle** : `ollama pull llama3.2` (ou votre modèle préféré)
3. **Démarrez le proxy Python** : `python local_todo/ollama-proxy.py` (inclus avec le module)
4. **Configurez dans FoundryVTT** :
   - Ouvrez les paramètres du module
   - Fournisseur IA : `Ollama (Local)`
   - URL du Serveur : `http://localhost:3100`
   - Modèle par Défaut : `llama3.2`

#### Option 2 : OpenAI (ChatGPT)
1. **Obtenez une clé API** : [https://platform.openai.com/api-keys](https://platform.openai.com/api-keys)
2. **Configurez dans FoundryVTT** :
   - Fournisseur IA : `OpenAI (ChatGPT)`
   - Clé API : Votre clé OpenAI
   - Modèle par Défaut : `gpt-4` ou `gpt-3.5-turbo`

#### Option 3 : Anthropic (Claude)
1. **Obtenez une clé API** : [https://console.anthropic.com/](https://console.anthropic.com/)
2. **Configurez dans FoundryVTT** :
   - Fournisseur IA : `Anthropic (Claude)`
   - Clé API : Votre clé Anthropic
   - Modèle par Défaut : `claude-3-sonnet-20240229`

#### Option 4 : Mistral AI
1. **Obtenez une clé API** : [https://console.mistral.ai/](https://console.mistral.ai/)
2. **Configurez dans FoundryVTT** :
   - Fournisseur IA : `Mistral AI`
   - Clé API : Votre clé Mistral
   - Modèle par Défaut : `mistral-large-latest`

### 🎮 Guide d'Utilisation

#### Chat IA Basique
```
/ia Bonjour, peux-tu m'aider à créer une rencontre de taverne ?
/ai Quelles sont les règles de lutte dans D&D 5e ?
```

#### Lister les Modèles Disponibles
```
/ia -list                    # Affiche les modèles pour le fournisseur actuel
```

#### Gestion des Conversations
```
/ia -conv on                 # Active le mode conversation (contexte préservé)
/ia -conv off                # Désactive le mode conversation (messages isolés)
/ia -conv status             # Affiche les statistiques de conversation
/ia -conv save masession     # Sauvegarde la conversation courante
/ia -conv load masession     # Charge une conversation sauvegardée
/ia -conv list               # Liste toutes les conversations sauvegardées
/ia -conv print              # Affiche la conversation courante
/ia -conv print masession    # Affiche une conversation sauvegardée
/ia -clear                   # Efface la conversation courante
```

#### Variables de Session (Ajustement du comportement IA)
```
/ia -set temperature 0.8     # Contrôle de créativité (0.0 = focalisé, 2.0 = créatif)
/ia -set model gpt-4         # Change de modèle
/ia -set top_p 0.9           # Échantillonnage nucleus
/ia -set top_k 40            # Échantillonnage Top-K
/ia -set num_ctx 4096        # Taille de la fenêtre de contexte
/ia -set                     # Affiche toutes les variables courantes
```

#### Commandes Directes Ollama (Uniquement avec le fournisseur Ollama)
```
/ia :pull llama3.2           # Télécharge un modèle du registre Ollama
/ia :list                    # Liste tous les modèles installés localement
/ia :rm ancien_modele        # Supprime un modèle local
/ia :cp source dest          # Copie/renomme un modèle
/ia :show llama3.2           # Affiche les informations du modèle
/ia :ps                      # Affiche les processus en cours
```

#### Debug & Aide
```
/ia -debug                   # Diagnostics de connectivité complets
/ia -help                    # Affiche toutes les commandes
```

### 🔍 Dépannage

#### Problèmes Ollama
- **"Proxy non accessible"** → Démarrez le proxy Python : `python local_todo/ollama-proxy.py`
- **"Ollama non accessible"** → Assurez-vous qu'Ollama tourne : `ollama serve`
- **"Modèle introuvable"** → Téléchargez le modèle : `/ia :pull nom_modele`

#### Problèmes API Externes
- **"Échec d'authentification"** → Vérifiez votre clé API dans les paramètres du module
- **"Limite de débit atteinte"** → Vous avez dépassé votre quota API, attendez ou améliorez votre plan
- **"Modèle non disponible"** → Vérifiez le nom du modèle et votre niveau d'accès au compte

#### Problèmes Généraux
- **Commandes non reconnues** → Assurez-vous que le module est activé dans les paramètres du monde
- **Pas de réponse de l'IA** → Exécutez `/ia -debug` pour vérifier la connectivité
- **Performance lente** → Désactivez le mode conversation ou réduisez la taille du contexte

### 📚 Que Pouvez-Vous Faire Avec Ce Module ?

- **Clarifications de Règles** - Interrogez l'IA sur les règles et mécaniques du jeu
- **Génération de PNJ** - Créez des PNJ détaillés avec personnalités et histoires
- **Idées de Scénario** - Générez des accroches d'aventure et rebondissements
- **Construction de Monde** - Obtenez de l'aide pour créer des lieux, factions et lore
- **Conception de Rencontres** - Construisez des rencontres de combat équilibrées
- **Génération de Dialogues** - Créez des dialogues de PNJ à la volée
- **Interprétation de Règles** - Obtenez de l'aide pour comprendre des mécaniques complexes
- **Résumés de Session** - Maintenez le contexte de conversation tout au long de votre session

### 🛣️ Feuille de Route

Voir [TODO.md](TODO.md) pour les plans de développement détaillés :

- 🧠 **Résumé Automatique de Conversations** - Résumés générés par IA de longues conversations
- 🌐 **Accès Web pour Ollama** - Activer les recherches internet via proxy
- 📚 **Modules de Systèmes de Jeu** - Résumés de règles préchargés pour D&D 5e, Pathfinder, etc.
- 🎨 **Support Multi-modal** - Génération et analyse d'images
- 📊 **Analytiques d'Utilisation** - Suivez l'utilisation et les coûts de l'IA

---

## 🤝 Contributing

Contributions are welcome! Whether you want to:
- 🐛 Report bugs or issues
- 💡 Suggest new features
- 🔧 Submit pull requests
- 🌍 Add translations for new languages
- 📚 Create game system rule modules

Les contributions sont les bienvenues ! Que vous souhaitiez :
- 🐛 Signaler des bugs ou problèmes
- 💡 Suggérer de nouvelles fonctionnalités
- 🔧 Soumettre des pull requests
- 🌍 Ajouter des traductions pour de nouvelles langues
- 📚 Créer des modules de règles de systèmes de jeu

## 📄 License / Licence

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

Ce projet est sous licence MIT - voir le fichier [LICENSE](LICENSE) pour les détails.

## 🙏 Acknowledgments / Remerciements

- **Ollama Team** - For the excellent local AI platform / Pour l'excellente plateforme IA locale
- **FoundryVTT Community** - For feedback and support / Pour les retours et le soutien
- **AI Providers** - OpenAI, Anthropic, Mistral for their APIs / Pour leurs APIs
- **Contributors** - Everyone who helps improve this module / Tous ceux qui aident à améliorer ce module

## 📞 Support

- 🐛 **Issues**: GitHub Issues (coming soon / à venir)
- 💬 **Discussions**: GitHub Discussions (coming soon / à venir)
- 📧 **Contact**: zol.jeux69@gmail.com

---

**Made with ❤️ for the FoundryVTT community / Fait avec ❤️ pour la communauté FoundryVTT**

**Version**: 1.0.0 | **FoundryVTT**: 13+ | **License**: MIT
