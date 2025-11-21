# Multi-AI Chat Integration pour FoundryVTT v13

## 🎯 Objectif du projet
Créer un module FoundryVTT permettant d'intégrer plusieurs fournisseurs d'IA (Ollama local, OpenAI, Claude, Mistral) directement dans le chat de jeu pour assister les Maîtres du Donjon et joueurs avec de l'IA conversationnelle.

## 📁 Structure du projet

### 1. Module FoundryVTT (`ollama-chat/`)
```
ollama-chat/
├── module.json              # Configuration du module
├── scripts/ollama-chat.js   # Script principal multi-provider
├── styles/ollama-chat.css   # Styles visuels
├── lang/fr.json            # Traductions françaises
├── lang/en.json            # Traductions anglaises
├── proxy/                   # Proxy Python officiel pour Ollama
│   └── ollama-proxy.py     # Serveur proxy CORS
├── README.md               # Documentation bilingue
├── CLAUDE.md               # Instructions pour Claude Code
├── TODO.md                 # Feuille de route
└── .gitignore              # Fichiers ignorés par git
```

### 2. Proxy Python (`proxy/ollama-proxy.py v1.1.0`)
Serveur proxy multi-backend standalone pour résoudre les problèmes CORS et fournir un point d'accès unifié pour 9 backends locaux différents.

## 🔧 Architecture technique

### Architecture Multi-Backend (v1.1.0)

#### Pour Backends Locaux (Ollama, LM Studio, LocalAI, etc.)
- **Problème CORS** : FoundryVTT ne peut pas accéder directement aux serveurs locaux
- **Solution** : Proxy Python unifié sur localhost:3100 avec deux modes

**Mode Traduction** (Ollama uniquement):
```
FoundryVTT → Proxy Python (port 3100) → Ollama (port 11434)
               ↓
       Traduction API OpenAI ↔ Ollama
```

**Mode Pass-Through** (LM Studio, LocalAI, vLLM, etc.):
```
FoundryVTT → Proxy Python (port 3100) → Backend Local
               ↓
         Relay transparent (API OpenAI)
```

**Usage**: `python proxy/ollama-proxy.py 3100 [backend]`

#### Pour APIs Cloud (OpenAI, Claude, Mistral)
- **Connexion directe** : FoundryVTT → HTTPS API (pas de proxy)
- **Authentification** : Headers API key (Bearer token ou x-api-key)
- **Format** : APIs OpenAI-compatible ou format natif (Claude)

## 🎮 Fonctionnalités implémentées

### Fournisseurs IA supportés (v1.1.0)

**Backends Locaux** (via proxy Python v1.1):
- **Ollama** - Modèles locaux (Llama, Mistral, etc.) avec gestion des modèles
- **LM Studio** - Interface locale conviviale avec API OpenAI
- **LocalAI** - Remplacement local de l'API OpenAI
- **vLLM** - Moteur d'inférence haute performance
- **Text-Generation-WebUI** - WebUI Oobabooga avec extension OpenAI
- **Jan** - Application desktop pour LLM locaux
- **Llamafile** - Exécutables LLM en fichier unique
- **llama.cpp** - Implémentation C++ efficace via llama-server
- **GPT4All** - Plateforme locale facile à utiliser

**Services Cloud** (connexion directe):
- **OpenAI (ChatGPT)** - GPT-3.5, GPT-4, GPT-4o
- **Anthropic (Claude)** - Claude 3 Sonnet, Opus, Haiku
- **Mistral AI** - Mistral Large, Medium, Small
- **Custom API** - Configuration personnalisée

### Commandes générales du module
- **`/ia [message]`** ou **`/ai [message]`** - Dialogue avec l'IA (les deux fonctionnent à l'identique)
- **`/ia -list`** - Liste des modèles disponibles
- **`/ia -help`** - Aide du module
- **`/ia -debug`** - Informations de debug avec tests de connectivité
- **`/ia -clear`** - Effacer la conversation courante
- **`/ia -set [variable] [valeur]`** - Définir variables de session

### Variables de session supportées
- **`temperature`** (0-2) - Contrôle la créativité
- **`top_k`** - Limitation du vocabulaire
- **`top_p`** (0-1) - Probabilité cumulative
- **`repeat_penalty`** - Pénalité de répétition
- **`seed`** - Graine pour reproductibilité
- **`num_predict`** - Nombre max de tokens générés
- **`num_ctx`** - Taille de la fenêtre de contexte
- **`model`** - Changement de modèle en cours de session

### Commandes de conversation (`/ia -conv`)
- **`/ia -conv on`** - Activer le mode conversation (contexte préservé)
- **`/ia -conv off`** - Désactiver le mode conversation (messages isolés)
- **`/ia -conv status`** - Afficher l'état de la conversation
- **`/ia -conv save [nom] [description]`** - Sauvegarder conversation
- **`/ia -conv load [nom]`** - Charger conversation (avec contexte IA)
- **`/ia -conv list`** - Lister conversations sauvegardées
- **`/ia -conv print`** - Afficher conversation courante
- **`/ia -conv print [nom]`** - Afficher conversation sauvegardée

### Commandes de gestion des modèles (`:` - Ollama uniquement)
⚠️ **Important**: Ces commandes ne fonctionnent qu'avec Ollama. Pour les autres backends (LM Studio, LocalAI, etc.), gérez les modèles via leur interface native.

- **`/ia :list`** - Liste des modèles locaux (API Ollama)
- **`/ia :pull [modèle]`** - Télécharger un modèle
- **`/ia :create [nom] [modelfile]`** - Créer un modèle personnalisé
- **`/ia :rm [modèle]`** - Supprimer un modèle
- **`/ia :cp [source] [dest]`** - Copier un modèle
- **`/ia :show [modèle]`** - Informations sur un modèle
- **`/ia :ps`** - Processus en cours
- **`/ia :help`** - Aide commandes directes

### Paramètres configurables
- **Fournisseur IA** (Ollama, OpenAI, Anthropic, Mistral, Custom)
- **URL du serveur** (pour Ollama: http://localhost:3100)
- **URL API** (pour APIs externes)
- **Clé API** (pour fournisseurs externes)
- **Modèle par défaut** (selon le fournisseur)
- **Notifications d'envoi** (défaut: désactivées)
- **Conversations sauvegardées** (persistance automatique)

## 🚀 Évolution du projet

### Version 1.0 - Multi-Provider Architecture (Actuelle)
- **Support multi-fournisseurs** (Ollama, OpenAI, Claude, Mistral, Custom)
- **Système de conversation avancé** (on/off, save/load/list/print)
- **Variables de session** complètes
- **Internationalisation** (français/anglais)
- **Tests de connectivité** en temps réel
- **Affichage de statut** au démarrage
- **Support double commande** (`/ia` et `/ai`)
- **Debug avancé** avec recommandations

### Version initiale (Archive)
- Extension navigateur pour contourner CORS
- API directe vers Ollama
- Commandes basiques

### Version intermédiaire (Archive)
- Ajout du proxy Python
- Support des commandes avec ":"
- Amélioration de l'interface

## 🛠️ Défis techniques résolus

### 1. Compatibilité FoundryVTT v13
- Migration de `handleChatMessage()` vers `Hooks.on('chatMessage')`
- Gestion asynchrone des commandes
- Syntaxe moderne JavaScript

### 2. Architecture Multi-Provider
- **Abstraction des fournisseurs** avec configuration unifiée
- **Authentification flexible** (Bearer, x-api-key, pas de clé)
- **Format de requête adaptatif** (OpenAI standard, Claude natif, Ollama)
- **Extraction de réponse** selon format fournisseur
- **Tests de connectivité** spécifiques par provider

### 3. Problèmes CORS (Ollama uniquement)
- Proxy Python avec traduction d'API
- Headers CORS automatiques
- Support des requêtes preflight

### 4. Parsing des commandes
- Distinction claire entre commandes et messages
- Support des préfixes "-" (générales), "-conv" (conversations) et ":" (Ollama)
- Logique robuste de détection
- Support double commande `/ia` et `/ai`

### 5. Interface utilisateur
- Aide compacte (font-size: 12px, titres h4)
- Messages stylisés avec CSS
- Debug informatif avec recommandations
- Notifications optionnelles
- Affichage de statut au démarrage

### 6. Gestion du serveur proxy Ollama
- Démarrage automatique d'Ollama
- Mode debug avec logs détaillés
- Mode normal avec interface compacte
- Arrêt propre multi-plateforme (Windows/Linux)

### 7. Internationalisation FoundryVTT
- **API game.i18n** pour toutes les chaînes de caractères
- **Fichiers de langue** fr.json/en.json complets (aide, notifications, UI)
- **Localisation automatique** selon la langue de FoundryVTT
- **Messages d'erreur** et notifications internationalisés

### 8. Système de conversation avancé
- **Mode toggle** : on/off pour activer/désactiver le contexte
- **Persistance** : sauvegarde dans les paramètres FoundryVTT
- **Contexte IA** : l'historique complet est préservé lors du chargement
- **Métadonnées** : modèle, timestamp, utilisateur, description
- **Affichage** : rejeu complet des conversations pour révision
- **Statut** : affichage de l'état et statistiques

### 9. Variables de session
- **Compatibilité complète** avec les paramètres Ollama
- **Validation** des types et plages de valeurs
- **Application automatique** à chaque requête
- **Gestion du modèle** via variables de session

### 10. Diagnostics avancés
- **Tests de connectivité** au démarrage et à la demande
- **Détection intelligente** de la configuration (proxy/direct/API)
- **Recommandations** contextuelles selon les erreurs
- **Support multi-provider** dans les tests

## 📋 Utilisation

### Démarrage avec Ollama (Local)
1. `ollama serve` (démarrer Ollama)
2. `python proxy/ollama-proxy.py` (démarrer le proxy)
3. Activer le module dans FoundryVTT
4. Configurer le provider sur "Ollama (Local)"
5. Utiliser les commandes `/ia` ou `/ai` dans le chat

### Démarrage avec API Externe
1. Obtenir une clé API de votre fournisseur
2. Activer le module dans FoundryVTT
3. Configurer le provider et la clé API
4. Utiliser les commandes `/ia` ou `/ai` dans le chat

### Configuration
- Module Settings → Ollama Chat
- Choisir le fournisseur IA
- Configurer URL/Clé API selon le fournisseur
- Définir le modèle par défaut

### Exemples d'utilisation avancée
```
# Conversation basique
/ia Comment créer un sort de feu en D&D ?
/ai Génère-moi un PNJ aubergiste

# Variables de session
/ia -set temperature 1.2        # Plus créatif
/ia -set model gpt-4            # Changer de modèle
/ia -set                        # Voir toutes les variables

# Gestion des conversations
/ia -conv on                    # Activer le contexte
/ia -conv save ma_session Partie donjon Karak-Ankor
/ia -conv list                  # Voir toutes les conversations
/ia -conv status                # État de la conversation
/ia -conv print                 # Afficher conversation courante
/ia -conv load ma_session       # Charger avec contexte IA
/ia -conv off                   # Désactiver le contexte

# Commandes Ollama directes (uniquement avec provider Ollama)
/ia :pull llama3.2              # Télécharger un modèle
/ia :list                       # Voir tous les modèles locaux

# Debug
/ia -debug                      # Tests de connectivité complets
```

## 🔍 Points clés pour Claude Code

### Technologies utilisées
- **FoundryVTT v13** (Hooks API moderne)
- **Python 3** (serveur HTTP, threading) - pour proxy Ollama uniquement
- **JavaScript ES6+** (fetch, async/await)
- **CSS3** (animations, responsive)

### Bonnes pratiques appliquées
- **Gestion d'erreurs** robuste avec messages localisés
- **Logs de debug** détaillés
- **Interface responsive**
- **Code modulaire** et commenté
- **Compatibilité multi-plateforme**
- **Internationalisation** complète (FoundryVTT standards)
- **Architecture hiérarchique** des commandes
- **Validation des entrées** et feedback utilisateur
- **Abstraction multi-provider** pour faciliter l'ajout de nouveaux fournisseurs

### Architecture découplée
- **Module FoundryVTT** → Interface utilisateur + routage multi-provider
- **Proxy Python** → Traduction d'API et CORS (Ollama uniquement)
- **APIs externes** → Connexion directe HTTPS (OpenAI, Claude, Mistral)
- **Ollama** → Moteur d'IA local (optionnel)

## 🎯 État actuel du projet

Le module est **complet et production-ready** avec toutes les fonctionnalités d'un système de chat IA professionnel multi-provider :

### ✅ Fonctionnalités complètes
- **Multi-provider** (Ollama, OpenAI, Claude, Mistral, Custom)
- **Chat IA** avec contexte persistant
- **Gestion de conversations** (on/off, save/load/list/print, status)
- **Variables de session** (température, etc.)
- **Interface multilingue** (français/anglais)
- **Commandes hiérarchisées** (générales/-conv/:ollama)
- **Support double commande** (`/ia` et `/ai`)

### ✅ Qualité production
- **Gestion d'erreurs** robuste avec recommandations
- **Validation des entrées**
- **Messages d'aide** détaillés et localisés
- **Compatibilité FoundryVTT v13**
- **Tests de connectivité** intelligents
- **Affichage de statut** au démarrage
- **Documentation complète** (README bilingue)

### ✅ Extensibilité
- **Architecture modulaire** facilitant l'ajout de nouveaux providers
- **Configuration flexible** par provider
- **API JavaScript** pour intégration par d'autres modules (en développement)

**Le projet est prêt pour la production et l'utilisation en jeu ! 🚀**

**Version actuelle : 1.0.0**
