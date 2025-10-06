# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

This is a FoundryVTT v13 module called "**Multi-AI Chat Integration**" (formerly "Ollama Chat Integration") that allows users to interact with multiple AI providers directly from the FoundryVTT chat interface. 

**Current Version**: 2.0.0 (Multi-Provider Architecture)
**Status**: Production Ready with Advanced Features

### Supported AI Providers
- **Ollama** (local via Python proxy) - Local models like Llama, Mistral, CodeLlama
- **OpenAI** (ChatGPT) - GPT-3.5, GPT-4, GPT-4o via direct HTTPS API
- **Anthropic** (Claude) - Claude 3 Sonnet, Opus, Haiku via direct HTTPS API
- **Mistral AI** - Mistral Large, Medium, Small via direct HTTPS API
- **Custom API** endpoints - Configurable for other OpenAI-compatible services

### Major Features Implemented
- ✅ **Multi-Provider Architecture** with intelligent routing
- ✅ **Conversation Management** (on/off, save/load, context preservation)  
- ✅ **Advanced Debug System** with real-time connectivity testing
- ✅ **Startup Status Display** showing module health and connectivity
- ✅ **Complete Internationalization** (French/English)
- ✅ **Session Variables** for fine-tuning AI parameters
- ✅ **Conversation Control Commands** (`/ia -conv on/off/status`)
- ⏳ **JavaScript API** for other modules (`game.ollamaChat`) - In Development
- ⏳ **Automatic Conversation Summarization** with AI-generated summaries - Planned
- ⏳ **Internet Access for Ollama** via proxy enhancement - Planned
- ⏳ **Game System Rule Modules** (D&D 5e, Pathfinder, etc.) - Planned

## Architecture

### Core Components

- **Main Module** (`scripts/ollama-chat.js`): The primary JavaScript file containing the `OllamaChat` class that handles all module functionality
- **Module Manifest** (`module.json`): FoundryVTT v13 module configuration with compatibility settings, scripts, and metadata
- **Styling** (`styles/ollama-chat.css`): Custom CSS with gradient backgrounds and animations for AI responses
- **Localization** (`lang/fr.json`, `lang/en.json`): French and English language files with UI strings and messages

### Key Architecture Patterns

- **Multi-Provider Pattern**: Abstract provider system with `apiProviders` configuration and `getCurrentProviderConfig()`
- **Singleton Pattern**: Uses a global `ollamaChat` instance initialized via FoundryVTT hooks
- **Command Router Pattern**: Commands parsed through hierarchy (`-` general, `-conv` conversations, `:` Ollama-specific)
- **Conversation State Management**: Smart context handling with `conversationEnabled` toggle and summarization support
- **Settings Integration**: Leverages FoundryVTT's built-in settings system for multi-provider configuration
- **Event-Driven Architecture**: Hooks system for startup, ready, chat message handling, and status monitoring
- **Connectivity Testing**: Proactive diagnostic system with real-time provider availability checking

### Multi-Provider Architecture

The module now supports multiple AI providers with different connection patterns:

#### Ollama (Local with Proxy)
**IMPORTANT**: For Ollama, the Python proxy is **required**. The `local_todo/` directory contains the working proxy.

The Python HTTP proxy (`local_todo/ollama-proxy.py`) provides:
- Translation between OpenAI-compatible API format and Ollama's native API
- CORS handling for browser-based requests to local Ollama server
- Automatic Ollama server startup and monitoring
- Standardized endpoints for consistency

**Setup Requirement**: Start `ollama-proxy.py` before using Ollama with the FoundryVTT module.

#### External APIs (OpenAI, Claude, Mistral)
These providers connect directly via their respective APIs:
- **OpenAI**: Uses standard OpenAI API format with Bearer token authentication
- **Anthropic**: Uses Claude API format with x-api-key header
- **Mistral**: Uses OpenAI-compatible format with Bearer token
- **Custom**: Configurable API endpoint with flexible authentication

**Setup Requirement**: API keys must be configured in FoundryVTT module settings.

## Common Commands

### Configuration Steps

#### For Ollama (Local)
1. **Start Ollama Proxy** (REQUIRED): `python local_todo/ollama-proxy.py [port]` (default port 3100)
2. **Debug Mode**: `python local_todo/ollama-proxy.py -debug [port]`
3. **Test Connection**: `curl http://localhost:3100/v1/models`
4. **Configure Module**: Set AI Provider to "Ollama (Local)" in FoundryVTT module settings

#### For External APIs (OpenAI, Claude, Mistral)
1. **Obtain API Key**: Get your API key from your chosen provider
2. **Configure Module**: In FoundryVTT module settings:
   - Set AI Provider to your chosen service
   - Enter your API key
   - Optionally set custom API URL if different from defaults
   - Set default model name (e.g., "gpt-4", "claude-3-sonnet-20240229", "mistral-large-latest")

### In-Game Commands (via FoundryVTT chat)

#### Basic Commands
- **Send Message**: `/ia [message]` - Send message to configured AI provider
- **List Models**: `/ia -list` - Show available models for current provider  
- **Help**: `/ia -help` - Show command help
- **Debug Info**: `/ia -debug` - Show connection status and provider info
- **Clear Conversation**: `/ia -clear` - Reset conversation history

#### Conversation Management Commands  
- **Enable Context**: `/ia -conv on` - Enable conversation mode (context preserved)
- **Disable Context**: `/ia -conv off` - Disable conversation mode (isolated messages)
- **Conversation Status**: `/ia -conv status` - Show conversation state and statistics
- **Save Conversation**: `/ia -conv save [name] [description]` - Save current conversation
- **Load Conversation**: `/ia -conv load [name]` - Load saved conversation with context
- **List Conversations**: `/ia -conv list` - Show all saved conversations
- **Print Conversation**: `/ia -conv print [name]` - Display conversation messages

#### Session Variable Commands
- **Set Variable**: `/ia -set [variable] [value]` - Configure AI parameters
- **Show Variables**: `/ia -set` - Display all current session variables
- **Supported Variables**: `temperature`, `top_k`, `top_p`, `repeat_penalty`, `seed`, `num_predict`, `num_ctx`, `model`

#### Direct Ollama Commands (Only when provider is Ollama)
- **List Models**: `/ia :list` - List all locally available models
- **Pull Model**: `/ia :pull [model]` - Download a model from Ollama registry
- **Remove Model**: `/ia :rm [model]` - Delete a local model
- **Copy Model**: `/ia :cp [source] [destination]` - Copy/rename a model
- **Show Model**: `/ia :show [model]` - Display model information
- **Process Status**: `/ia :ps` - Show running processes

## Module Configuration

The module registers these FoundryVTT settings (updated for multi-provider):

### Core Provider Settings
- `aiProvider`: Selected AI provider (ollama, openai, anthropic, mistral, custom)
- `serverUrl`: Ollama proxy URL (default: http://localhost:3100) - Only for Ollama
- `apiUrl`: API URL for external providers (auto-configured for major providers)
- `apiKey`: API key for external providers (not needed for Ollama local)
- `defaultModel`: Default AI model (provider-specific, e.g., llama3.2, gpt-4, claude-3-sonnet)

### Legacy Settings (still supported)
- `showSendingNotif`: Toggle for request notifications

### Conversation Management (New)
- Conversation state is managed in memory with settings for:
  - `conversationEnabled`: Whether to maintain conversation context (toggled via `/ia -conv on/off`)
  - `maxRecentMessages`: Number of recent messages to keep before summarization
  - `summaryInterval`: Number of messages before triggering auto-summarization

## Development Notes

### Key Classes and Methods

#### Core Chat Methods
- `OllamaChat.sendToAI()`: Main chat method supporting all providers with conversation management
- `OllamaChat.sendToOllama()`: Legacy method, now calls `sendToAI()` for Ollama provider
- `OllamaChat.getCurrentProviderConfig()`: Returns current AI provider configuration
- `OllamaChat.buildRequestHeaders()`: Builds authentication headers for different providers

#### Conversation Management Methods
- `OllamaChat.toggleConversationMode(enabled)`: Enable/disable conversation context
- `OllamaChat.showConversationStatus()`: Display current conversation state and statistics
- `OllamaChat.handleConversationCommand()`: Parse and execute `/ia -conv` commands
- `OllamaChat.optimizeConversationWithSummary()`: Auto-summarization (planned)

#### Provider-Specific Methods
- `OllamaChat.handleColonCommand()`: Direct Ollama server command execution (`:pull`, `:list`, etc.)
- `OllamaChat.listModels()`: Model discovery via appropriate provider API endpoints

#### Status and Debug Methods
- `OllamaChat.showStartupStatus()`: Display module health at startup with connectivity tests
- `OllamaChat.testConnectivity()`: Comprehensive connectivity testing for current provider
- `OllamaChat.showDebugInfo()`: Enhanced debug information including provider status

### API Endpoints Used

#### Ollama (via Python Proxy)
- `/v1/chat/completions`: OpenAI-compatible chat endpoint (translated by proxy)
- `/v1/models`: OpenAI-compatible model listing
- `/api/*`: Direct proxy to Ollama server commands (tags, pull, create, etc.)

#### External Provider Endpoints
- **OpenAI**: `https://api.openai.com/v1/chat/completions`, `/v1/models`
- **Anthropic**: `https://api.anthropic.com/v1/messages` (custom format)
- **Mistral**: `https://api.mistral.ai/v1/chat/completions` (OpenAI-compatible)
- **Custom**: User-configurable endpoint with flexible request format

### Development Files in local_todo/
The `local_todo/` directory contains:
- **ollama-proxy.py**: The current working Python proxy (REQUIRED for Ollama operation)
- Browser extensions for Chrome and Firefox (experimental CORS alternatives)
- Various development experiments and prototypes

**Important**: Only `ollama-proxy.py` is needed for Ollama. External providers (OpenAI, Claude, Mistral) connect directly without proxy.

### Styling Classes
- `.ollama-response`: AI response messages with blue gradient (all providers)
- `.ollama-info`: Information messages with blue gradient  
- `.ollama-help`: Help messages with pink gradient
- `.ollama-debug`: Debug and status messages with distinct styling
- All messages include slide-in animations and responsive design

## Planned Features (TODO.md)

### Priority Development (Phase 1)
- **JavaScript API** (`game.ollamaChat`): Public API for other modules with `.chat()`, `.direct()`, `.command()` methods
- **Automatic Conversation Summarization**: AI-generated summaries of old messages to preserve context while reducing tokens
- **Enhanced Startup Diagnostics**: Comprehensive connectivity testing for all providers

### Future Development (Phase 2+)
- **Internet Access for Ollama**: Enhance Python proxy to support web searches and content fetching
- **Game System Rule Modules**: Loadable rule summaries for D&D 5e, Pathfinder, Call of Cthulhu, etc.
- **Multi-modal Support**: Image generation and analysis capabilities
- **Advanced UI**: Dedicated sidebar panel with conversation management

Refer to `TODO.md` for detailed specifications, roadmap, and technical architecture plans.