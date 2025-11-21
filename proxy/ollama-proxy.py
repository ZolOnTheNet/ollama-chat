#!/usr/bin/env python3
"""
Proxy HTTP pour connecter FoundryVTT à plusieurs backends LLM locaux
Version 1.1 - Support multi-backend (Ollama, LM Studio, LocalAI, vLLM, etc.)
Traduit automatiquement entre les formats d'API si nécessaire
Usage: python ollama-proxy.py [options] [port] [backend]
       python ollama-proxy.py 3100
       python ollama-proxy.py 3100 ollama
       python ollama-proxy.py 3100 lmstudio
       python ollama-proxy.py -debug 3100 localai
       python ollama-proxy.py -h
"""

VERSION = "1.1.0"

from http.server import HTTPServer, BaseHTTPRequestHandler
import urllib.request
import urllib.parse
import json
import time
import traceback
import sys
import subprocess
import os
import signal
import threading
import datetime
from collections import deque

# Configuration des backends supportés
BACKENDS = {
    'ollama': {
        'name': 'Ollama',
        'url': 'http://localhost:11434',
        'translate': True,  # Nécessite traduction OpenAI ↔ Ollama
        'description': 'Ollama local server'
    },
    'lmstudio': {
        'name': 'LM Studio',
        'url': 'http://localhost:1234',
        'translate': False,  # API OpenAI native
        'description': 'LM Studio local server'
    },
    'localai': {
        'name': 'LocalAI',
        'url': 'http://localhost:8080',
        'translate': False,  # API OpenAI compatible
        'description': 'LocalAI server'
    },
    'vllm': {
        'name': 'vLLM',
        'url': 'http://localhost:8000',
        'translate': False,  # API OpenAI compatible
        'description': 'vLLM inference server'
    },
    'textgen': {
        'name': 'Text-Generation-WebUI',
        'url': 'http://localhost:5000',
        'translate': False,  # Extension OpenAI active
        'description': 'Oobabooga Text-Generation-WebUI'
    },
    'jan': {
        'name': 'Jan',
        'url': 'http://localhost:1337',
        'translate': False,  # API OpenAI compatible
        'description': 'Jan local server'
    },
    'llamafile': {
        'name': 'Llamafile',
        'url': 'http://localhost:8080',
        'translate': False,  # API OpenAI compatible
        'description': 'Llamafile server'
    },
    'llamacpp': {
        'name': 'llama.cpp',
        'url': 'http://localhost:8080',
        'translate': False,  # llama-server compatible
        'description': 'llama.cpp server'
    },
    'gpt4all': {
        'name': 'GPT4All',
        'url': 'http://localhost:4891',
        'translate': False,  # API OpenAI compatible (versions récentes)
        'description': 'GPT4All local server'
    }
}

# Backend actuel (configuré au démarrage)
current_backend = 'ollama'

# Variables globales pour le monitoring
server_stats = {
    'start_time': None,
    'last_request_time': None,
    'last_request_preview': '',
    'last_error': '',
    'request_count': 0,
    'status': 'Démarrage...'
}

debug_mode = False
recent_logs = deque(maxlen=100)

def log_message(message, level='INFO'):
    """Système de log centralisé"""
    timestamp = datetime.datetime.now().strftime('%H:%M:%S')
    log_entry = f"[{timestamp}] {level}: {message}"
    
    if debug_mode:
        print(log_entry)
    else:
        recent_logs.append(log_entry)
        update_status_display()

def update_status_display():
    """Affichage du statut en mode limité"""
    if debug_mode:
        return
    
    # Effacer l'écran (compatible Windows/Linux)
    os.system('cls' if os.name == 'nt' else 'clear')
    
    print("🤖 Proxy Ollama Chat pour FoundryVTT")
    print("=" * 50)
    
    uptime = "N/A"
    if server_stats['start_time']:
        elapsed = datetime.datetime.now() - server_stats['start_time']
        uptime = str(elapsed).split('.')[0]
    
    last_req_time = "Jamais"
    if server_stats['last_request_time']:
        last_req_time = server_stats['last_request_time'].strftime('%H:%M:%S')
    
    print(f"📊 Status: {server_stats['status']}")
    print(f"⏱️  Uptime: {uptime}")
    print(f"📈 Requêtes: {server_stats['request_count']}")
    print(f"🕐 Dernière requête: {last_req_time}")
    
    if server_stats['last_request_preview']:
        preview = server_stats['last_request_preview'][:40] + "..." if len(server_stats['last_request_preview']) > 40 else server_stats['last_request_preview']
        print(f"📝 Aperçu: {preview}")
    
    if server_stats['last_error']:
        print(f"❌ Dernière erreur: {server_stats['last_error'][:60]}")
    
    print("-" * 50)
    print("🛑 Arrêt: Ctrl+C | 📋 Debug: relancer avec -debug")

class OllamaProxyHandler(BaseHTTPRequestHandler):

    def get_backend_url(self):
        """Récupère l'URL du backend actuel"""
        return BACKENDS[current_backend]['url']

    def needs_translation(self):
        """Vérifie si le backend nécessite une traduction de format"""
        return BACKENDS[current_backend]['translate']

    def log_message(self, format, *args):
        """Log custom des requêtes"""
        message = format % args
        log_message(f"📥 {message}", "REQUEST")
        
        # Mettre à jour les stats
        server_stats['last_request_time'] = datetime.datetime.now()
        server_stats['request_count'] += 1
        server_stats['status'] = 'En fonctionnement'
    
    def send_cors_headers(self):
        """Ajouter les headers CORS"""
        self.send_header('Access-Control-Allow-Origin', '*')
        self.send_header('Access-Control-Allow-Methods', 'GET, POST, OPTIONS')
        self.send_header('Access-Control-Allow-Headers', 'Content-Type, Authorization, x-api-key')
    
    def do_OPTIONS(self):
        """Gérer preflight CORS"""
        self.send_response(200)
        self.send_cors_headers()
        self.end_headers()
    
    def do_GET(self):
        if self.path.startswith('/v1/models'):
            self.handle_models()
        else:
            self.proxy_request('GET')
    
    def do_POST(self):
        if self.path.startswith('/v1/chat/completions'):
            self.handle_chat_completions()
        else:
            self.proxy_request('POST')
    
    def handle_chat_completions(self):
        """Gérer /v1/chat/completions (avec ou sans traduction selon le backend)"""
        try:
            content_length = int(self.headers.get('Content-Length', 0))
            if content_length == 0:
                raise ValueError("Pas de contenu dans la requête")

            body = self.rfile.read(content_length).decode('utf-8')
            api_request = json.loads(body)

            # Extraire le premier message pour l'aperçu
            messages = api_request.get('messages', [])
            if messages:
                last_message = messages[-1].get('content', '')
                server_stats['last_request_preview'] = last_message

            log_message(f"Chat request - Backend: {BACKENDS[current_backend]['name']}, Model: {api_request.get('model', 'non spécifié')}, Messages: {len(messages)}")

            if self.needs_translation():
                # Mode traduction (Ollama)
                self.handle_chat_with_translation(api_request)
            else:
                # Mode pass-through (LM Studio, LocalAI, etc.)
                self.handle_chat_passthrough(body)

        except Exception as e:
            error_msg = str(e)
            server_stats['last_error'] = error_msg
            log_message(f"Chat completions error: {error_msg}", "ERROR")

            error_response = {
                'error': {
                    'message': error_msg,
                    'type': 'server_error',
                    'code': 'backend_error'
                }
            }

            error_json = json.dumps(error_response)
            self.send_response(500)
            self.send_cors_headers()
            self.send_header('Content-Type', 'application/json')
            self.end_headers()
            self.wfile.write(error_json.encode('utf-8'))

    def handle_chat_with_translation(self, api_request):
        """Mode traduction pour Ollama"""
        # Convertir vers le format Ollama
        ollama_request = {
            'model': api_request.get('model', 'llama3.2'),
            'messages': api_request.get('messages', []),
            'stream': False
        }

        # Faire la requête vers Ollama
        ollama_response = self.make_backend_request('/api/chat', ollama_request)

        # Convertir la réponse Ollama vers format API standard
        api_response = {
            'id': f'chatcmpl-{int(time.time())}',
            'object': 'chat.completion',
            'created': int(time.time()),
            'model': ollama_request['model'],
            'choices': [{
                'index': 0,
                'message': {
                    'role': 'assistant',
                    'content': ollama_response['message']['content']
                },
                'finish_reason': 'stop'
            }],
            'usage': {
                'prompt_tokens': 0,
                'completion_tokens': 0,
                'total_tokens': 0
            }
        }

        response_len = len(api_response['choices'][0]['message']['content'])
        log_message(f"Chat response generated ({response_len} chars)")

        # Envoyer la réponse
        response_json = json.dumps(api_response, ensure_ascii=False, indent=2)

        self.send_response(200)
        self.send_cors_headers()
        self.send_header('Content-Type', 'application/json; charset=utf-8')
        self.send_header('Content-Length', str(len(response_json.encode('utf-8'))))
        self.end_headers()
        self.wfile.write(response_json.encode('utf-8'))

    def handle_chat_passthrough(self, body):
        """Mode pass-through pour backends compatibles OpenAI"""
        backend_url = self.get_backend_url() + '/v1/chat/completions'

        req = urllib.request.Request(
            backend_url,
            data=body.encode('utf-8'),
            headers={'Content-Type': 'application/json'},
            method='POST'
        )

        with urllib.request.urlopen(req, timeout=120) as response:
            response_data = response.read()

            log_message(f"Pass-through response received ({len(response_data)} bytes)")

            self.send_response(200)
            self.send_cors_headers()
            self.send_header('Content-Type', 'application/json; charset=utf-8')
            self.send_header('Content-Length', str(len(response_data)))
            self.end_headers()
            self.wfile.write(response_data)
    
    def handle_models(self):
        """Gérer /v1/models (avec ou sans traduction selon le backend)"""
        try:
            log_message(f'Models request - Backend: {BACKENDS[current_backend]["name"]}')

            if self.needs_translation():
                # Mode traduction (Ollama)
                backend_models = self.make_backend_request('/api/tags')

                # Convertir au format API standard
                api_models = {
                    'object': 'list',
                    'data': []
                }

                if 'models' in backend_models:
                    for model in backend_models['models']:
                        api_models['data'].append({
                            'id': model['name'],
                            'object': 'model',
                            'created': int(time.time()),
                            'owned_by': current_backend,
                            'permission': [],
                            'root': model['name'],
                            'parent': None
                        })

                model_names = [m['name'] for m in backend_models.get('models', [])]
                log_message(f"Models found: {len(api_models['data'])} ({', '.join(model_names[:3])}{'...' if len(model_names) > 3 else ''})")

            else:
                # Mode pass-through (déjà au format OpenAI)
                backend_url = self.get_backend_url() + '/v1/models'

                req = urllib.request.Request(backend_url, method='GET')
                with urllib.request.urlopen(req, timeout=30) as response:
                    api_models = json.loads(response.read().decode('utf-8'))

                model_count = len(api_models.get('data', []))
                log_message(f"Models found: {model_count}")

            response_json = json.dumps(api_models, indent=2)

            self.send_response(200)
            self.send_cors_headers()
            self.send_header('Content-Type', 'application/json')
            self.end_headers()
            self.wfile.write(response_json.encode('utf-8'))

        except Exception as e:
            error_msg = str(e)
            server_stats['last_error'] = error_msg
            log_message(f"Models error: {error_msg}", "ERROR")

            error_response = {'error': {'message': error_msg}}
            error_json = json.dumps(error_response)

            self.send_response(500)
            self.send_cors_headers()
            self.send_header('Content-Type', 'application/json')
            self.end_headers()
            self.wfile.write(error_json.encode('utf-8'))
    
    def proxy_request(self, method):
        """Proxy direct vers le backend (pour autres endpoints)"""
        try:
            backend_url = self.get_backend_url() + self.path
            log_message(f"Proxy {method} {self.path} -> {BACKENDS[current_backend]['name']}")

            data = None
            if method == 'POST':
                content_length = int(self.headers.get('Content-Length', 0))
                if content_length > 0:
                    data = self.rfile.read(content_length)

            req = urllib.request.Request(
                backend_url,
                data=data,
                headers={'Content-Type': 'application/json'},
                method=method
            )

            with urllib.request.urlopen(req, timeout=120) as response:
                response_data = response.read()

                self.send_response(response.getcode())
                self.send_cors_headers()
                self.send_header('Content-Type', 'application/json')
                self.send_header('Content-Length', str(len(response_data)))
                self.end_headers()
                self.wfile.write(response_data)

                log_message(f"Proxy response: {response.getcode()}")

        except Exception as e:
            error_msg = str(e)
            server_stats['last_error'] = error_msg
            log_message(f"Proxy error: {error_msg}", "ERROR")

            error_response = json.dumps({
                'error': error_msg,
                'proxy': 'FoundryVTT-Multi-LLM-Proxy'
            }).encode('utf-8')

            self.send_response(500)
            self.send_cors_headers()
            self.send_header('Content-Type', 'application/json')
            self.end_headers()
            self.wfile.write(error_response)

    def make_backend_request(self, endpoint, data=None):
        """Fonction utilitaire pour faire des requêtes vers le backend"""
        url = self.get_backend_url() + endpoint

        req_data = None
        if data:
            req_data = json.dumps(data).encode('utf-8')

        req = urllib.request.Request(
            url,
            data=req_data,
            headers={'Content-Type': 'application/json'},
            method='POST' if data else 'GET'
        )

        with urllib.request.urlopen(req, timeout=120) as response:
            return json.loads(response.read().decode('utf-8'))

def check_backend_running():
    """Vérifier si le backend actuel est en cours d'exécution"""
    try:
        backend_url = BACKENDS[current_backend]['url']

        # Tester selon le type de backend
        if current_backend == 'ollama':
            test_url = backend_url + '/api/version'
        else:
            # Pour les backends compatibles OpenAI, tester /v1/models
            test_url = backend_url + '/v1/models'

        response = urllib.request.urlopen(test_url, timeout=5)
        return True
    except:
        return False

def start_backend():
    """Démarrer le backend (uniquement pour Ollama)"""
    if current_backend != 'ollama':
        log_message(f"Auto-démarrage non supporté pour {BACKENDS[current_backend]['name']}", "WARNING")
        return False

    log_message("Ollama non détecté, tentative de démarrage...")
    
    try:
        if os.name == 'nt':  # Windows
            commands = [
                ['ollama', 'serve'],
                ['C:\\Users\\%USERNAME%\\AppData\\Local\\Programs\\Ollama\\ollama.exe', 'serve'],
                ['ollama.exe', 'serve']
            ]
        else:  # Linux/Mac
            commands = [
                ['ollama', 'serve'],
                ['/usr/local/bin/ollama', 'serve'],
                ['/usr/bin/ollama', 'serve']
            ]
        
        for cmd in commands:
            try:
                log_message(f"Essai: {' '.join(cmd)}")
                if os.name == 'nt':
                    subprocess.Popen(cmd, 
                                   creationflags=subprocess.CREATE_NEW_CONSOLE,
                                   stdout=subprocess.DEVNULL,
                                   stderr=subprocess.DEVNULL)
                else:
                    subprocess.Popen(cmd,
                                   stdout=subprocess.DEVNULL,
                                   stderr=subprocess.DEVNULL)
                
                log_message("Attente du démarrage d'Ollama...")
                for i in range(30):
                    time.sleep(1)
                    if check_backend_running():
                        log_message("Ollama démarré avec succès!")
                        return True
                    if i % 5 == 0 and debug_mode:
                        log_message(f"... {i+1}/30 secondes")
                
            except Exception as e:
                log_message(f"Échec: {e}", "ERROR")
                continue
        
        log_message("Impossible de démarrer Ollama automatiquement", "ERROR")
        return False
        
    except Exception as e:
        log_message(f"Erreur lors du démarrage d'Ollama: {e}", "ERROR")
        return False

def show_help():
    """Afficher l'aide"""
    print(f"🤖 Proxy Multi-LLM pour FoundryVTT - Version {VERSION}")
    print("=" * 60)
    print()
    print("Usage:")
    print("  python ollama-proxy.py [options] [port] [backend]")
    print()
    print("Options:")
    print("  -h, --help     Afficher cette aide")
    print("  -debug         Mode debug avec logs détaillés")
    print()
    print("Backends supportés:")
    for key, backend in BACKENDS.items():
        translate_info = "(traduction)" if backend['translate'] else "(pass-through)"
        print(f"  {key:12} - {backend['name']:25} {translate_info}")
        print(f"               URL par défaut: {backend['url']}")
    print()
    print("Exemples:")
    print("  python ollama-proxy.py                     # Port 3100, backend ollama")
    print("  python ollama-proxy.py 3100 lmstudio       # LM Studio sur port 3100")
    print("  python ollama-proxy.py -debug 8080 localai # LocalAI en mode debug")
    print()
    print("Endpoints disponibles:")
    print("  /v1/chat/completions   - API Chat (standard OpenAI)")
    print("  /v1/models             - Liste des modèles")
    print("  /api/*                 - Proxy direct vers backend")
    print()
    print("Tests de fonctionnement:")
    print("  # Lister les modèles")
    print("  curl http://localhost:3100/v1/models")
    print()
    print("  # Test de chat")
    print('  curl -X POST http://localhost:3100/v1/chat/completions \\')
    print('    -H "Content-Type: application/json" \\')
    print('    -d \'{"model":"llama3.2","messages":[{"role":"user","content":"Hello"}]}\'')
    print()
    print("Configuration FoundryVTT:")
    print("  Module Multi-AI Chat - URL du serveur: http://localhost:3100")
    print()

def parse_args():
    """Parser les arguments de ligne de commande"""
    global debug_mode, current_backend

    args = sys.argv[1:]
    port = 3100
    backend = 'ollama'

    if '-h' in args or '--help' in args:
        show_help()
        sys.exit(0)

    if '-debug' in args:
        debug_mode = True
        args.remove('-debug')

    # Parser port et backend
    for arg in args:
        # Vérifier si c'est un port
        try:
            port_candidate = int(arg)
            if port_candidate < 1 or port_candidate > 65535:
                raise ValueError("Port invalide")
            port = port_candidate
            continue
        except ValueError:
            pass

        # Vérifier si c'est un backend
        if arg.lower() in BACKENDS:
            backend = arg.lower()

    current_backend = backend
    return port

def main():
    global debug_mode

    port = parse_args()

    backend_name = BACKENDS[current_backend]['name']
    backend_url = BACKENDS[current_backend]['url']

    if not debug_mode:
        print(f"🤖 Proxy Multi-LLM pour FoundryVTT - Version {VERSION}")
        print(f"Backend: {backend_name}")
        print("Initialisation...")
    else:
        print(f"🤖 Proxy Multi-LLM pour FoundryVTT - Version {VERSION} (Mode Debug)")
        print(f"📡 Port configuré: {port}")
        print(f"🔌 Backend: {backend_name} ({current_backend})")
        print(f"🌐 URL backend: {backend_url}")

    # Vérifier et démarrer le backend si nécessaire
    if not check_backend_running():
        server_stats['status'] = f'Démarrage {backend_name}...'
        log_message(f"{backend_name} n'est pas en cours d'exécution", "WARNING")

        if current_backend == 'ollama':
            if start_backend():
                log_message(f"{backend_name} démarré automatiquement")
                server_stats['status'] = f'{backend_name} prêt'
            else:
                log_message(f"Veuillez démarrer {backend_name} manuellement", "ERROR")
                server_stats['status'] = f'Erreur - {backend_name} manquant'
                if not debug_mode:
                    print(f"❌ Veuillez démarrer {backend_name} manuellement")
                sys.exit(1)
        else:
            log_message(f"Veuillez démarrer {backend_name} manuellement", "ERROR")
            server_stats['status'] = f'Erreur - {backend_name} non accessible'
            if not debug_mode:
                print(f"❌ Veuillez démarrer {backend_name} sur {backend_url}")
            sys.exit(1)
    else:
        log_message(f"{backend_name} détecté et fonctionnel")
        server_stats['status'] = f'{backend_name} connecté'
    
    server_stats['start_time'] = datetime.datetime.now()
    
    if debug_mode:
        print(f"\n📡 Démarrage du proxy sur http://localhost:{port}")
        print(f"🎯 Redirection vers {backend_url}")
        mode = "Traduction OpenAI ↔ Ollama" if BACKENDS[current_backend]['translate'] else "Pass-through OpenAI"
        print(f"⚙️  Mode: {mode}")
        print(f"\n📋 Endpoints disponibles:")
        print(f"   http://localhost:{port}/v1/chat/completions (API Chat)")
        print(f"   http://localhost:{port}/v1/models (Liste modèles)")
        print(f"   http://localhost:{port}/api/* (proxy direct vers backend)")
        print(f"\n📝 Configuration FoundryVTT:")
        print(f"   Module Multi-AI Chat - URL du serveur: http://localhost:{port}")
        print(f"\n🛑 Arrêt: Ctrl+C")
    
    # Variable globale pour le serveur
    server = None
    shutdown_event = threading.Event()
    
    def signal_handler(sig, frame):
        print("\n🛑 Signal d'arrêt reçu...")
        shutdown_event.set()
        if server:
            # Fermer le serveur dans un thread séparé
            def shutdown_server():
                try:
                    server.shutdown()
                    server.server_close()
                except Exception as e:
                    print(f"Erreur shutdown: {e}")
            
            shutdown_thread = threading.Thread(target=shutdown_server)
            shutdown_thread.daemon = True
            shutdown_thread.start()
            
            # Attendre maximum 2 secondes
            shutdown_thread.join(timeout=2.0)
        
        print("✅ Arrêt terminé")
        os._exit(0)
    
    # Installer les handlers de signal
    signal.signal(signal.SIGINT, signal_handler)
    if hasattr(signal, 'SIGTERM'):
        signal.signal(signal.SIGTERM, signal_handler)
    
    try:
        server = HTTPServer(('localhost', port), OllamaProxyHandler)
        
        # Affichage initial en mode limité
        if not debug_mode:
            update_status_display()
        
        print("🚀 Serveur démarré. Ctrl+C pour arrêter.")
        
        # Démarrer le serveur dans un thread séparé
        server_thread = threading.Thread(target=server.serve_forever)
        server_thread.daemon = True
        server_thread.start()
        
        # Boucle principale - attendre le signal d'arrêt
        try:
            while not shutdown_event.is_set():
                shutdown_event.wait(1.0)  # Vérifier toutes les secondes
        except KeyboardInterrupt:
            print("\n🛑 Ctrl+C détecté")
            shutdown_event.set()
    
    except Exception as e:
        print(f"❌ Erreur démarrage serveur: {e}")
        sys.exit(1)
    
    finally:
        if server:
            try:
                server.shutdown()
                server.server_close()
            except:
                pass
        print("🔚 Fin du programme")
        os._exit(0)

if __name__ == '__main__':
    main()