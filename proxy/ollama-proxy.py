#!/usr/bin/env python3
"""
Proxy HTTP pour connecter FoundryVTT à Ollama v10
Traduit automatiquement entre les formats d'API
Usage: python ollama-proxy.py [options] [port]
       python ollama-proxy.py 3100
       python ollama-proxy.py -debug 3100
       python ollama-proxy.py -h
"""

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
    OLLAMA_BASE = "http://localhost:11434"
    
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
        """Gérer /v1/chat/completions (format API standard -> Ollama)"""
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
            
            log_message(f"Chat request - Model: {api_request.get('model', 'non spécifié')}, Messages: {len(messages)}")
            
            # Convertir vers le format Ollama
            ollama_request = {
                'model': api_request.get('model', 'llama3.2'),
                'messages': api_request.get('messages', []),
                'stream': False
            }
            
            # Faire la requête vers Ollama
            ollama_response = self.make_ollama_request('/api/chat', ollama_request)
            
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
            
        except Exception as e:
            error_msg = str(e)
            server_stats['last_error'] = error_msg
            log_message(f"Chat completions error: {error_msg}", "ERROR")
            
            error_response = {
                'error': {
                    'message': error_msg,
                    'type': 'server_error',
                    'code': 'ollama_error'
                }
            }
            
            error_json = json.dumps(error_response)
            self.send_response(500)
            self.send_cors_headers()
            self.send_header('Content-Type', 'application/json')
            self.end_headers()
            self.wfile.write(error_json.encode('utf-8'))
    
    def handle_models(self):
        """Gérer /v1/models (lister les modèles au format API standard)"""
        try:
            log_message('Models request')
            
            ollama_models = self.make_ollama_request('/api/tags')
            
            # Convertir au format API standard
            api_models = {
                'object': 'list',
                'data': []
            }
            
            if 'models' in ollama_models:
                for model in ollama_models['models']:
                    api_models['data'].append({
                        'id': model['name'],
                        'object': 'model',
                        'created': int(time.time()),
                        'owned_by': 'ollama',
                        'permission': [],
                        'root': model['name'],
                        'parent': None
                    })
            
            model_names = [m['name'] for m in ollama_models.get('models', [])]
            log_message(f"Models found: {len(api_models['data'])} ({', '.join(model_names[:3])}{'...' if len(model_names) > 3 else ''})")
            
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
        """Proxy direct vers Ollama (pour autres endpoints)"""
        try:
            ollama_url = self.OLLAMA_BASE + self.path
            log_message(f"Proxy {method} {self.path}")
            
            data = None
            if method == 'POST':
                content_length = int(self.headers.get('Content-Length', 0))
                if content_length > 0:
                    data = self.rfile.read(content_length)
            
            req = urllib.request.Request(
                ollama_url,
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
                'proxy': 'FoundryVTT-Ollama-Chat'
            }).encode('utf-8')
            
            self.send_response(500)
            self.send_cors_headers()
            self.send_header('Content-Type', 'application/json')
            self.end_headers()
            self.wfile.write(error_response)
    
    def make_ollama_request(self, endpoint, data=None):
        """Fonction utilitaire pour faire des requêtes vers Ollama"""
        url = self.OLLAMA_BASE + endpoint
        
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

def check_ollama_running():
    """Vérifier si Ollama est en cours d'exécution"""
    try:
        response = urllib.request.urlopen('http://localhost:11434/api/version', timeout=5)
        return True
    except:
        return False

def start_ollama():
    """Démarrer Ollama"""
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
                    if check_ollama_running():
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
    print("🤖 Proxy Ollama Chat pour FoundryVTT")
    print("=" * 50)
    print()
    print("Usage:")
    print("  python ollama-proxy.py [options] [port]")
    print()
    print("Options:")
    print("  -h, --help     Afficher cette aide")
    print("  -debug         Mode debug avec logs détaillés")
    print()
    print("Exemples:")
    print("  python ollama-proxy.py                 # Port 3100 par défaut")
    print("  python ollama-proxy.py 8080            # Port personnalisé")
    print("  python ollama-proxy.py -debug 3100     # Mode debug")
    print()
    print("Endpoints disponibles:")
    print("  /v1/chat/completions   - API Chat pour Ollama Chat")
    print("  /v1/models            - Liste des modèles")
    print("  /api/*                - Proxy direct vers Ollama")
    print()
    print("Tests de fonctionnement:")
    print("  # Lister les modèles")
    print("  curl http://localhost:3100/v1/models")
    print()
    print("  # Test de chat")
    print('  curl -X POST http://localhost:3100/v1/chat/completions \\')
    print('    -H "Content-Type: application/json" \\')
    print('    -d {"model":"llama3.2","messages":[{"role":"user","content":"Hello"}]}')
    print()
    print("Configuration FoundryVTT:")
    print("  Module Ollama Chat - URL du serveur: http://localhost:3100")
    print()

def parse_args():
    """Parser les arguments de ligne de commande"""
    global debug_mode
    
    args = sys.argv[1:]
    port = 3100
    
    if '-h' in args or '--help' in args:
        show_help()
        sys.exit(0)
    
    if '-debug' in args:
        debug_mode = True
        args.remove('-debug')
    
    for arg in args:
        try:
            port = int(arg)
            if port < 1 or port > 65535:
                raise ValueError("Port invalide")
            break
        except ValueError:
            continue
    
    return port

def main():
    global debug_mode
    
    port = parse_args()
    
    if not debug_mode:
        print("🤖 Proxy Ollama Chat pour FoundryVTT")
        print("Initialisation...")
    else:
        print("🤖 Proxy Ollama Chat pour FoundryVTT (Mode Debug)")
        print(f"📡 Port configuré: {port}")
    
    # Vérifier et démarrer Ollama si nécessaire
    if not check_ollama_running():
        server_stats['status'] = 'Démarrage Ollama...'
        log_message("Ollama n'est pas en cours d'exécution", "WARNING")
        if start_ollama():
            log_message("Ollama démarré automatiquement")
            server_stats['status'] = 'Ollama prêt'
        else:
            log_message("Veuillez démarrer Ollama manuellement: ollama serve", "ERROR")
            server_stats['status'] = 'Erreur - Ollama manquant'
            if not debug_mode:
                print("❌ Veuillez démarrer Ollama manuellement: ollama serve")
            sys.exit(1)
    else:
        log_message("Ollama détecté et fonctionnel")
        server_stats['status'] = 'Ollama connecté'
    
    server_stats['start_time'] = datetime.datetime.now()
    
    if debug_mode:
        print(f"\n📡 Démarrage du proxy sur http://localhost:{port}")
        print(f"🎯 Redirection vers http://localhost:11434")
        print(f"\n📋 Endpoints disponibles:")
        print(f"   http://localhost:{port}/v1/chat/completions (pour Ollama Chat)")
        print(f"   http://localhost:{port}/v1/models")
        print(f"   http://localhost:{port}/api/* (proxy direct vers Ollama)")
        print(f"\n📝 Configuration FoundryVTT:")
        print(f"   Module Ollama Chat - URL du serveur: http://localhost:{port}")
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