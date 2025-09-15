import os
from dotenv import load_dotenv

load_dotenv()

print("Environment Variables Test:")
print(f"SECRET_KEY: {'✅ Set' if os.getenv('SECRET_KEY') else '❌ Not set'}")
print(f"GOOGLE_MAPS_API_KEY: {'✅ Set' if os.getenv('GOOGLE_MAPS_API_KEY') else '❌ Not set'}")
print(f"DEBUG: {os.getenv('DEBUG', 'Not set')}")
print(f"DATABASE_URL: {os.getenv('DATABASE_URL', 'Not set')}")

# ==========================================
# app.py - Main Flask Application (PYTHON)
# ==========================================

from flask import Flask, render_template, request, jsonify, session, redirect, url_for, flash
import requests
import os
from datetime import datetime
import sqlite3
from werkzeug.security import generate_password_hash, check_password_hash
from functools import wraps

app = Flask(__name__)
app.secret_key = 'your-secret-key-here'  # Change this in production

# Configuration
GOOGLE_MAPS_API_KEY = os.getenv('GOOGLE_MAPS_API_KEY', 'your_google_maps_key')
UBER_SERVER_TOKEN = os.getenv('UBER_SERVER_TOKEN', 'your_uber_token')

# Database setup
def init_db():
    conn = sqlite3.connect('transport.db')
    c = conn.cursor()
    
    # Users table
    c.execute('''CREATE TABLE IF NOT EXISTS users (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        email TEXT UNIQUE NOT NULL,
        password_hash TEXT NOT NULL,
        budget_preference INTEGER DEFAULT 50,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )''')
    
    # Search history table
    c.execute('''CREATE TABLE IF NOT EXISTS search_history (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER,
        from_location TEXT,
        to_location TEXT,
        budget INTEGER,
        search_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users (id)
    )''')
    
    conn.commit()
    conn.close()

# Initialize database on startup
init_db()

# Login required decorator
def login_required(f):
    @wraps(f)
    def decorated_function(*args, **kwargs):
        if 'user_id' not in session:
            return redirect(url_for('login'))
        return f(*args, **kwargs)
    return decorated_function

# ==========================================
# Transportation API Services
# ==========================================

class GoogleMapsAPI:
    def __init__(self):
        self.api_key = GOOGLE_MAPS_API_KEY
        self.base_url = 'https://maps.googleapis.com/maps/api'
    
    def geocode_address(self, address):
        try:
            response = requests.get(
                f"{self.base_url}/geocode/json",
                params={'address': address, 'key': self.api_key}
            )
            data = response.json()
            
            if data['status'] == 'OK':
                location = data['results'][0]['geometry']['location']
                return {'lat': location['lat'], 'lng': location['lng']}
            return None
        except Exception as e:
            print(f"Geocoding error: {e}")
            return None
    
    def get_directions(self, origin, destination):
        try:
            response = requests.get(
                f"{self.base_url}/directions/json",
                params={
                    'origin': origin,
                    'destination': destination,
                    'key': self.api_key
                }
            )
            data = response.json()
            
            if data['status'] == 'OK':
                route = data['routes'][0]['legs'][0]
                return {
                    'distance': route['distance']['text'],
                    'duration': route['duration']['text'],
                    'distance_value': route['distance']['value'],
                    'duration_value': route['duration']['value']
                }
            return None
        except Exception as e:
            print(f"Directions error: {e}")
            return None

class TransportService:
    def __init__(self):
        self.google_maps = GoogleMapsAPI()
    
    def get_mock_transport_options(self, from_addr, to_addr, budget):
        """Mock transport options for demonstration"""
        options = [
            {
                'provider': 'Uber',
                'type': 'UberX',
                'price': 15.50,
                'duration': 12,
                'icon': 'car'
            },
            {
                'provider': 'Uber',
                'type': 'UberPool',
                'price': 9.25,
                'duration': 18,
                'icon': 'car'
            },
            {
                'provider': 'Lyft',
                'type': 'Lyft',
                'price': 14.75,
                'duration': 13,
                'icon': 'car'
            },
            {
                'provider': 'Public Transit',
                'type': 'Bus + Metro',
                'price': 2.50,
                'duration': 35,
                'icon': 'bus'
            },
            {
                'provider': 'Taxi',
                'type': 'Yellow Cab',
                'price': 18.00,
                'duration': 15,
                'icon': 'car'
            }
        ]
        
        # Filter by budget and sort by price
        filtered_options = [opt for opt in options if opt['price'] <= budget]
        filtered_options.sort(key=lambda x: x['price'])
        
        return filtered_options
    
    def search_transport(self, from_addr, to_addr, budget):
        # Get coordinates (optional - for real API integration)
        from_coords = self.google_maps.geocode_address(from_addr)
        to_coords = self.google_maps.geocode_address(to_addr)
        
        # Get route info (optional)
        route_info = None
        if from_coords and to_coords:
            route_info = self.google_maps.get_directions(
                f"{from_coords['lat']},{from_coords['lng']}",
                f"{to_coords['lat']},{to_coords['lng']}"
            )
        
        # Get transport options (using mock data for demo)
        options = self.get_mock_transport_options(from_addr, to_addr, budget)
        
        return {
            'options': options,
            'route_info': route_info,
            'from_coords': from_coords,
            'to_coords': to_coords
        }

transport_service = TransportService()

# ==========================================
# Routes
# ==========================================

@app.route('/')
def index():
    return render_template('index.html')

@app.route('/register', methods=['GET', 'POST'])
def register():
    if request.method == 'POST':
        email = request.form['email']
        password = request.form['password']
        budget_preference = request.form.get('budget_preference', 50)
        
        # Check if user exists
        conn = sqlite3.connect('transport.db')
        c = conn.cursor()
        c.execute('SELECT id FROM users WHERE email = ?', (email,))
        if c.fetchone():
            flash('Email already registered')
            conn.close()
            return render_template('register.html')
        
        # Create user
        password_hash = generate_password_hash(password)
        c.execute('INSERT INTO users (email, password_hash, budget_preference) VALUES (?, ?, ?)',
                  (email, password_hash, budget_preference))
        conn.commit()
        conn.close()
        
        flash('Registration successful! Please login.')
        return redirect(url_for('login'))
    
    return render_template('register.html')

@app.route('/login', methods=['GET', 'POST'])
def login():
    if request.method == 'POST':
        email = request.form['email']
        password = request.form['password']
        
        conn = sqlite3.connect('transport.db')
        c = conn.cursor()
        c.execute('SELECT id, password_hash FROM users WHERE email = ?', (email,))
        user = c.fetchone()
        conn.close()
        
        if user and check_password_hash(user[1], password):
            session['user_id'] = user[0]
            session['email'] = email
            return redirect(url_for('dashboard'))
        else:
            flash('Invalid email or password')
    
    return render_template('login.html')

@app.route('/logout')
def logout():
    session.clear()
    return redirect(url_for('index'))

@app.route('/dashboard')
@login_required
def dashboard():
    # Get user's recent searches
    conn = sqlite3.connect('transport.db')
    c = conn.cursor()
    c.execute('''SELECT from_location, to_location, budget, search_date 
                 FROM search_history WHERE user_id = ? 
                 ORDER BY search_date DESC LIMIT 5''', (session['user_id'],))
    recent_searches = c.fetchall()
    conn.close()
    
    return render_template('dashboard.html', recent_searches=recent_searches)

@app.route('/search', methods=['GET', 'POST'])
@login_required
def search():
    if request.method == 'POST':
        from_location = request.form['from_location']
        to_location = request.form['to_location']
        budget = float(request.form['budget'])
        
        # Save search to history
        conn = sqlite3.connect('transport.db')
        c = conn.cursor()
        c.execute('INSERT INTO search_history (user_id, from_location, to_location, budget) VALUES (?, ?, ?, ?)',
                  (session['user_id'], from_location, to_location, budget))
        conn.commit()
        conn.close()
        
        # Search transport options
        results = transport_service.search_transport(from_location, to_location, budget)
        
        return render_template('search_results.html', 
                               results=results, 
                               from_location=from_location,
                               to_location=to_location,
                               budget=budget)
    
    return render_template('search.html')

@app.route('/api/search', methods=['POST'])
@login_required
def api_search():
    """API endpoint for AJAX search"""
    data = request.get_json()
    from_location = data.get('from_location')
    to_location = data.get('to_location')
    budget = float(data.get('budget', 50))
    
    results = transport_service.search_transport(from_location, to_location, budget)
    return jsonify(results)

@app.route('/book/<provider>/<transport_type>')
@login_required
def book_transport(provider, transport_type):
    # This would integrate with actual booking APIs
    flash(f'Booking {transport_type} with {provider} - Feature coming soon!')
    return redirect(url_for('dashboard'))

if __name__ == '__main__':
    app.run(debug=True)

# ==========================================
# requirements.txt
# ==========================================

