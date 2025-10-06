# TODO.md - Feuille de Route Module Multi-IA

## 🎯 Vue d'Ensemble

Ce fichier contient les améliorations prévues et les fonctionnalités à développer pour le module Multi-IA FoundryVTT.

**État Actuel** : Module multi-fournisseurs fonctionnel avec Ollama, OpenAI, Claude, Mistral
**Version** : 2.0 (Multi-Provider)
**Dernière MAJ** : 2025-01-14

---

## 🔄 En Cours de Développement

### ✅ Récemment Complété
- [x] Architecture multi-fournisseurs (Ollama, OpenAI, Claude, Mistral, Custom)
- [x] Système de debug avancé avec tests de connectivité
- [x] Commandes de contrôle conversation (`/ia -conv on/off/status`)
- [x] Affichage de statut au démarrage du module
- [x] Internationalisation complète (FR/EN)

### 🔧 Fonctionnalités Prioritaires (Sprint Actuel)

#### 1. **API JavaScript Publique** 📡
- [ ] Exposition de l'API via `game.ollamaChat`
- [ ] Méthode `game.ollamaChat.chat(message, options)` - Interface complète avec parsing `/ia`
- [ ] Méthode `game.ollamaChat.direct(message, useConversation=true)` - Chat direct sans parsing
- [ ] Méthode `game.ollamaChat.command(commandString)` - Exécution de commandes module
- [ ] Méthodes utilitaires (`getStatus()`, `toggleConversation()`, `listModels()`)
- [ ] Documentation complète de l'API pour développeurs
- [ ] Exemples d'intégration avec autres modules

#### 2. **Système de Résumé Automatique des Conversations** 🧠
- [ ] Implémentation du résumé intelligent avec Ollama
- [ ] Gestion des intervalles configurables (temps/nombre de messages)
- [ ] Fusion automatique des anciens et nouveaux résumés
- [ ] Optimisation des tokens avec préservation du contexte
- [ ] Tests avec longues conversations (>50 messages)

#### 2. **Accès Internet pour Ollama via Proxy** 🌐
- [ ] Modification du proxy Python pour supporter les requêtes web
- [ ] Intégration d'un navigateur web simple dans le proxy
- [ ] Commandes spéciales pour recherche web (`/ia -web [requête]`)
- [ ] Gestion des timeouts et restrictions de sécurité
- [ ] Cache local des résultats de recherche

#### 3. **Système de Modules de Jeu** 📚
- [ ] Architecture de chargement de fichiers de règles
- [ ] Création de résumés pour systèmes populaires :
  - [ ] D&D 5e (SRD)
  - [ ] Pathfinder 2e
  - [ ] Call of Cthulhu 7e
  - [ ] Vampire: The Masquerade V5
  - [ ] Warhammer 40k (Dark Heresy)
- [ ] Interface MJ pour créer des modules personnalisés
- [ ] Système de tags pour organiser les connaissances
- [ ] Commandes d'activation/désactivation de modules (`/ia -module [nom] on/off`)

---

## 🚀 Fonctionnalités Avancées (Roadmap Long Terme)

### Groupe A : Performance & Optimisation

#### **Gestion Avancée de la Mémoire**
- [ ] Cache intelligent des contextes par conversation
- [ ] Compression automatique des anciens messages
- [ ] Sauvegarde persistante des résumés dans IndexedDB
- [ ] Nettoyage automatique des données anciennes

#### **Optimisation des Requêtes**
- [ ] Streaming en temps réel pour les réponses longues
- [ ] Requêtes parallèles pour plusieurs fournisseurs
- [ ] Système de fallback automatique (OpenAI → Claude → Ollama)
- [ ] Pool de connexions réutilisables

### Groupe B : Interface & UX

#### **Interface Graphique Avancée**
- [ ] Panneau de contrôle dédié dans la sidebar FoundryVTT
- [ ] Visualisation graphique des conversations
- [ ] Éditeur de prompts avec syntaxe highlighting
- [ ] Historique des commandes avec auto-complétion

#### **Personnalisation**
- [ ] Thèmes visuels pour différents fournisseurs d'IA
- [ ] Avatars personnalisés pour chaque IA
- [ ] Sons de notification configurables
- [ ] Raccourcis clavier personnalisables

### Groupe C : Fonctionnalités IA Avancées

#### **Multi-Modal Support**
- [ ] Support des images (GPT-4V, Claude 3)
- [ ] Génération d'images (DALL-E, Midjourney)
- [ ] Analyse de PDF et documents
- [ ] Transcription audio (Whisper)

#### **Workflows Intelligents**
- [ ] Chaînes de prompts automatisées
- [ ] Templates de scénarios générés par IA
- [ ] Création automatique de PNJ avec stats
- [ ] Génération de cartes et descriptions de lieux

---

## 🛠️ Détails Techniques

### Architecture Technique Cible

```
FoundryVTT Module
├── Core Engine (Multi-Provider)
├── Conversation Manager (avec résumés)
├── Game Modules System
├── Web Access Proxy
├── Cache & Storage Layer
└── UI Components
```

### Dépendances & Prérequis
- **FoundryVTT** v13+ (compatible v14)
- **Python 3.8+** (pour le proxy étendu)
- **Node.js 18+** (pour outils de build avancés)
- **Storage** : ~50MB pour cache + modules de jeu

### Configuration Recommandée
```javascript
// Paramètres optimaux pour production
conversationTimeout: 60, // minutes
maxRecentMessages: 15,
summaryInterval: 25,
webAccessEnabled: true,
gameModulesEnabled: true,
cacheSize: 100 // MB
```

---

## 🔍 Spécifications Détaillées

### 1. API JavaScript Publique

**Objectif** : Permettre à d'autres modules d'interagir facilement avec le système d'IA

**Interface Publique Proposée** :
```javascript
// Accès global via game
game.ollamaChat = {
  
  // Chat avec parsing complet des commandes /ia
  async chat(message, options = {}) {
    // Équivalent à taper "/ia [message]" dans le chat
    // Gère automatiquement les commandes, le routage, etc.
    return await this.processFullCommand(message, options);
  },
  
  // Chat direct vers le fournisseur IA configuré
  async direct(message, useConversation = true, options = {}) {
    // Envoi direct sans parsing des commandes
    // useConversation : true = avec contexte, false = message isolé
    return await this.sendDirectMessage(message, useConversation, options);
  },
  
  // Exécution de commandes du module (pas du fournisseur)
  async command(commandString) {
    // Équivalent à "/ia -debug", "/ia -conv status", etc.
    // Parse et exécute les commandes internes du module
    return await this.executeModuleCommand(commandString);
  },
  
  // Méthodes utilitaires
  getStatus() {
    // Retourne l'état complet du module
    return {
      provider: this.aiProvider,
      conversationEnabled: this.conversationEnabled,
      messageCount: this.currentConversation.length,
      hasApiKey: !!this.apiKey
    };
  },
  
  toggleConversation(enabled) {
    // Active/désactive le mode conversation
    return this.toggleConversationMode(enabled);
  },
  
  async listModels() {
    // Récupère la liste des modèles disponibles
    return await this.getAvailableModels();
  },
  
  // Gestion des événements
  on(event, callback) {
    // Événements : 'message-sent', 'response-received', 'conversation-toggled'
    this.addEventListener(event, callback);
  }
};
```

**Exemples d'Utilisation** :
```javascript
// Module externe voulant utiliser l'IA
class MyModule {
  async askAI(question) {
    // Chat avec parsing complet
    const response = await game.ollamaChat.chat(question);
    return response;
  }
  
  async quickQuery(query) {
    // Chat direct sans conversation
    const response = await game.ollamaChat.direct(query, false);
    return response;
  }
  
  async getDebugInfo() {
    // Commande du module
    await game.ollamaChat.command('-debug');
  }
}

// Intégration dans un autre module
Hooks.on('ready', () => {
  if (game.ollamaChat) {
    // Écouter les réponses IA
    game.ollamaChat.on('response-received', (response) => {
      console.log('IA a répondu:', response);
    });
    
    // Utiliser l'IA pour générer du contenu
    game.ollamaChat.direct('Génère un nom de PNJ fantasy')
      .then(name => console.log('Nouveau PNJ:', name));
  }
});
```

**Options Avancées** :
```javascript
const options = {
  provider: 'openai',        // Forcer un fournisseur spécifique
  model: 'gpt-4',           // Forcer un modèle spécifique
  temperature: 0.8,          // Paramètres de génération
  maxTokens: 200,           // Limite de tokens
  displayInChat: false,     // Ne pas afficher dans le chat FoundryVTT
  timeout: 30000           // Timeout en millisecondes
};

await game.ollamaChat.direct('Question secrète', true, options);
```

### 2. Système de Résumé Automatique

**Objectif** : Maintenir le contexte tout en optimisant les performances

**Algorithme Proposé** :
```javascript
if (messages.length > maxRecentMessages) {
  const oldMessages = messages.slice(0, -maxRecentMessages);
  const summary = await createSummary(oldMessages);
  const contextMessage = {
    role: "system", 
    content: `Contexte: ${summary}`
  };
  return [contextMessage, ...recentMessages];
}
```

**Paramètres Configurables** :
- Nombre de messages récents à conserver (10-20)
- Intervalle de résumé (20-50 messages)
- Longueur maximale du résumé (200-500 tokens)

### 2. Accès Internet via Proxy

**Architecture** :
```
FoundryVTT → Proxy Python → Web APIs/Search
                ↓
           Ollama Local (avec contexte web)
```

**Fonctionnalités** :
- Recherche web sécurisée (Google, DuckDuckGo)
- Extraction de contenu de pages web
- Résumé automatique des résultats
- Cache local des recherches récentes

**Sécurité** :
- Whitelist de domaines autorisés
- Timeout des requêtes (10s max)
- Limitation du nombre de requêtes/minute
- Filtrage du contenu malveillant

### 3. Modules de Jeu

**Structure des Fichiers de Règles** :
```json
{
  "gameSystem": "dnd5e",
  "version": "2024.1",
  "sections": {
    "combat": "Résumé des règles de combat...",
    "spells": "Liste et descriptions des sorts...",
    "classes": "Descriptions des classes...",
    "equipment": "Armes, armures et équipement..."
  },
  "quickRules": {
    "advantage": "Lancez deux d20, prenez le meilleur",
    "conditions": "Liste des conditions et effets"
  }
}
```

**Interface MJ** :
- Éditeur de modules personnalisés
- Import/export de fichiers de règles
- Partage communautaire de modules
- Validation automatique du format

---

## 📊 Métriques & Objectifs

### Objectifs de Performance
- **Temps de réponse** : <2s pour messages simples, <5s pour recherches web
- **Mémoire** : <100MB d'utilisation RAM côté client
- **Cache** : 90% de hit rate pour règles fréquentes
- **Réseau** : <1MB/minute de trafic moyen

### Objectifs UX
- **Facilité d'utilisation** : Nouvelle commande apprise en <30s
- **Fiabilité** : 99% de disponibilité pour Ollama local
- **Réactivité** : Interface fluide même avec 100+ messages en conversation

---

## 🎮 Cas d'Usage Cibles

### API JavaScript - Intégrations Possibles

#### **1. Module de Génération de Contenu**
```javascript
// Module qui génère automatiquement des PNJ
class NPCGenerator {
  async generateNPC(context) {
    const prompt = `Génère un PNJ pour ${context.location} avec profession ${context.job}`;
    const response = await game.ollamaChat.direct(prompt, false);
    return this.parseNPCData(response);
  }
}
```

#### **2. Assistant de Règles Intelligent**  
```javascript
// Module qui répond aux questions de règles
class RulesAssistant {
  async askRule(ruleQuery) {
    await game.ollamaChat.command('-module dnd5e on');
    return await game.ollamaChat.chat(`Règle: ${ruleQuery}`);
  }
}
```

#### **3. Générateur de Scénarios**
```javascript
// Module qui crée des événements narratifs
class StoryGenerator {
  async generateEvent(party, location) {
    const prompt = `Crée un événement narratif pour un groupe de ${party.length} aventuriers en ${location}`;
    return await game.ollamaChat.direct(prompt, true); // Avec contexte
  }
}
```

#### **4. Chat Bot Personnalisé**
```javascript
// Module qui crée un assistant spécialisé
class GameMasterBot {
  constructor() {
    game.ollamaChat.on('response-received', this.logResponse);
  }
  
  async askAdvice(situation) {
    return await game.ollamaChat.chat(`En tant que MJ expérimenté, que conseillerais-tu pour: ${situation}`);
  }
}
```

### 1. **MJ Expérimenté**
- Gestion de sessions longues avec contexte préservé
- Accès rapide aux règles pendant le jeu
- Génération d'éléments narratifs en temps réel

### 2. **MJ Débutant**
- Assistance pour l'application des règles
- Suggestions de narration et d'actions
- Aide à la création de scénarios

### 3. **Joueur Actif**
- Consultation des règles sans interrompre le jeu
- Aide pour la création de personnage
- Suggestions tactiques contextuelles

---

## 📅 Planning Prévisionnel

### Phase 1 (2-3 semaines) - Fondations
- [x] Architecture multi-provider ✅
- [x] Système de contrôle conversation ✅
- [ ] **API JavaScript publique** (`game.ollamaChat`)
- [ ] Résumé automatique des conversations
- [ ] Tests et optimisation

### Phase 2 (3-4 semaines) - Extensions
- [ ] Accès web via proxy
- [ ] Premiers modules de jeu (D&D 5e, Pathfinder)
- [ ] Interface de gestion des modules

### Phase 3 (2-3 semaines) - Polissage
- [ ] Interface graphique avancée
- [ ] Optimisations de performance
- [ ] Documentation complète
- [ ] Tests utilisateur étendus

### Phase 4 (Continu) - Maintenance
- [ ] Corrections de bugs
- [ ] Nouveaux modules de jeu
- [ ] Intégration communautaire
- [ ] Mise à jour fournisseurs IA

---

## 🤝 Contributions

### Comment Contribuer
1. **Modules de Jeu** : Créer des résumés de règles pour nouveaux systèmes
2. **Traductions** : Ajouter support pour nouvelles langues
3. **Tests** : Rapporter bugs et problèmes de performance
4. **Idées** : Proposer nouvelles fonctionnalités via Issues

### Guidelines
- Code documenté et testé
- Respect de l'architecture existante
- Compatibilité FoundryVTT v13+
- Performance et sécurité prioritaires

---

*Dernière mise à jour : 2025-01-14*
*Maintenu par : ZolOnTheNet*