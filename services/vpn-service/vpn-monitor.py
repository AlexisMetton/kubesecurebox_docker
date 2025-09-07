#!/usr/bin/env python3
"""
Service de monitoring VPN pour KubeSecureBox
Surveille l'état de la connexion ProtonVPN et expose une API REST
"""

from flask import Flask, jsonify
import requests
import subprocess
import json
import time
import os
from datetime import datetime

app = Flask(__name__)

class VPNMonitor:
    def __init__(self):
        self.last_check = None
        self.vpn_status = {
            'connected': False,
            'public_ip': None,
            'location': None,
            'isp': None,
            'country': None,
            'city': None,
            'openvpn_status': False,
            'last_updated': None
        }
    
    def check_openvpn_status(self):
        """Vérifie si OpenVPN est en cours d'exécution"""
        try:
            result = subprocess.run(['pgrep', 'openvpn'], 
                                  capture_output=True, text=True)
            return result.returncode == 0
        except Exception:
            return False
    
    def get_public_ip_info(self):
        """Récupère les informations de l'IP publique"""
        try:
            # Utiliser plusieurs services pour la fiabilité
            services = [
                'https://ipinfo.io/json',
                'https://api.ipify.org?format=json',
                'https://httpbin.org/ip'
            ]
            
            for service in services:
                try:
                    response = requests.get(service, timeout=10)
                    if response.status_code == 200:
                        data = response.json()
                        
                        if 'ip' in data:
                            return {
                                'ip': data['ip'],
                                'location': data.get('loc', 'Non disponible'),
                                'isp': data.get('org', 'Non disponible'),
                                'country': data.get('country', 'Non disponible'),
                                'city': data.get('city', 'Non disponible')
                            }
                except Exception:
                    continue
            
            return None
        except Exception as e:
            print(f"Erreur lors de la récupération de l'IP: {e}")
            return None
    
    def update_status(self):
        """Met à jour le statut VPN"""
        try:
            # Vérifier OpenVPN
            openvpn_running = self.check_openvpn_status()
            
            # Récupérer les informations IP
            ip_info = self.get_public_ip_info()
            
            # Mettre à jour le statut
            self.vpn_status['openvpn_status'] = openvpn_running
            self.vpn_status['connected'] = openvpn_running and ip_info is not None
            self.vpn_status['last_updated'] = datetime.now().isoformat()
            
            if ip_info:
                self.vpn_status['public_ip'] = ip_info['ip']
                self.vpn_status['location'] = ip_info['location']
                self.vpn_status['isp'] = ip_info['isp']
                self.vpn_status['country'] = ip_info['country']
                self.vpn_status['city'] = ip_info['city']
            
            self.last_check = time.time()
            
        except Exception as e:
            print(f"Erreur lors de la mise à jour du statut: {e}")

# Instance globale du moniteur
vpn_monitor = VPNMonitor()

@app.route('/api/vpn/status', methods=['GET'])
def get_vpn_status():
    """Endpoint pour obtenir le statut VPN"""
    vpn_monitor.update_status()
    return jsonify(vpn_monitor.vpn_status)

@app.route('/api/vpn/health', methods=['GET'])
def health_check():
    """Endpoint de santé"""
    return jsonify({
        'status': 'healthy',
        'service': 'vpn-monitor',
        'timestamp': datetime.now().isoformat()
    })

@app.route('/api/vpn/connect', methods=['POST'])
def connect_vpn():
    """Endpoint pour forcer la connexion VPN"""
    try:
        # Redémarrer OpenVPN
        subprocess.run(['pkill', 'openvpn'], capture_output=True)
        time.sleep(2)
        
        # Relancer OpenVPN
        subprocess.Popen([
            'openvpn', 
            '--config', '/app/protonvpn.ovpn',
            '--auth-user-pass', '/app/auth.txt',
            '--daemon'
        ])
        
        return jsonify({
            'status': 'success',
            'message': 'Connexion VPN initiée'
        })
    except Exception as e:
        return jsonify({
            'status': 'error',
            'message': str(e)
        }), 500

@app.route('/api/vpn/disconnect', methods=['POST'])
def disconnect_vpn():
    """Endpoint pour déconnecter le VPN"""
    try:
        subprocess.run(['pkill', 'openvpn'], capture_output=True)
        return jsonify({
            'status': 'success',
            'message': 'VPN déconnecté'
        })
    except Exception as e:
        return jsonify({
            'status': 'error',
            'message': str(e)
        }), 500

if __name__ == '__main__':
    print("🔒 Démarrage du service de monitoring VPN...")
    app.run(host='0.0.0.0', port=8080, debug=False)