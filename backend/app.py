import os
import json
import traceback
from datetime import datetime, timedelta
from functools import wraps

import bcrypt
import jwt
from dotenv import load_dotenv
from flask import Flask, request, send_from_directory, jsonify, session
from flask_cors import CORS
from flask_session import Session
from mysql.connector import Error, connect
from PIL import Image
from werkzeug.utils import secure_filename

# Load environment variables
load_dotenv()

# ==============================
# Config Class
# ==============================
class Config:
    SECRET_KEY = os.environ['SECRET_KEY']
    JWT_SECRET_KEY = os.environ.get('JWT_SECRET_KEY', SECRET_KEY)
    JWT_ALGORITHM = 'HS256'
    JWT_ACCESS_TOKEN_EXPIRES = timedelta(hours=1)

    SESSION_TYPE = 'filesystem'
    SESSION_COOKIE_SAMESITE = 'Lax'
    SESSION_COOKIE_SECURE = os.environ.get('FLASK_ENV') == 'production'
    PERMANENT_SESSION_LIFETIME = timedelta(hours=1)

    UPLOAD_FOLDER = os.path.join(os.getcwd(), 'uploads')
    MAX_CONTENT_LENGTH = 50 * 1024 * 1024  # 50MB

    DB_CONFIG = {
        'host': os.environ.get('DB_HOST', 'localhost'),
        'user': os.environ.get('DB_USER', 'root'),
        'password': os.environ.get('DB_PASSWORD', ''),
        'database': os.environ.get('DB_NAME', 'medical_steganography')
    }

# ==============================
# Initialize Flask App
# ==============================
app = Flask(__name__)
app.config.from_object(Config)
os.makedirs(app.config['UPLOAD_FOLDER'], exist_ok=True)

Session(app)
CORS(app, resources={r"/*": {"origins": ["http://localhost:3000"], "supports_credentials": True}})

# ==============================
# DB Utils
# ==============================
def db_connection():
    try:
        return connect(**app.config['DB_CONFIG'])
    except Error as e:
        app.logger.error(f"Database connection error: {e}")
        return None

def with_db_connection(func):
    @wraps(func)
    def wrapper(*args, **kwargs):
        conn = db_connection()
        if not conn:
            return jsonify({'error': 'Database connection failed'}), 500
        try:
            cursor = conn.cursor(dictionary=True)
            kwargs.update({'conn': conn, 'cursor': cursor})
            return func(*args, **kwargs)
        except Error as e:
            app.logger.error(f"Database error: {e}")
            return jsonify({'error': str(e)}), 500
        finally:
            cursor.close()
            if conn.is_connected():
                conn.close()
    return wrapper

# ==============================
# Auth Utils
# ==============================
def login_required(f):
    @wraps(f)
    def decorated(*args, **kwargs):
        auth_header = request.headers.get('Authorization')
        if auth_header and auth_header.startswith('Bearer '):
            try:
                token = auth_header.split()[1]
                payload = jwt.decode(token, app.config['JWT_SECRET_KEY'], algorithms=[app.config['JWT_ALGORITHM']])
                kwargs['current_user'] = payload
                return f(*args, **kwargs)
            except jwt.ExpiredSignatureError:
                return jsonify({'error': 'Token expired'}), 401
            except jwt.InvalidTokenError as e:
                app.logger.warning(f"Invalid token: {str(e)}")
        if session.get('logged_in'):
            kwargs['current_user'] = {'user_id': session.get('user_id'), 'email': session.get('user_email')}
            return f(*args, **kwargs)
        return jsonify({'error': 'Unauthorized - Please log in'}), 401
    return decorated

def create_token(user_data):
    payload = {
        'user_id': user_data['id'],
        'email': user_data['email'],
        'exp': datetime.utcnow() + app.config['JWT_ACCESS_TOKEN_EXPIRES']
    }
    return jwt.encode(payload, app.config['JWT_SECRET_KEY'], algorithm=app.config['JWT_ALGORITHM'])

# ==============================
# Steganography Placeholder
# ==============================
def lsb_embed(img, data):
    return img

def lsb_extract(img):
    return "Extracted data"

def embed_data_in_image(image_path, data, method="lsb"):
    img = Image.open(image_path).convert("RGB")
    if isinstance(data, (dict, list)):
        data = json.dumps(data)
    if method == "lsb":
        stego_img = lsb_embed(img, data)
    else:
        stego_img = img
    stego_path = image_path.replace("secured_", "stego_")
    stego_img.save(stego_path)
    return stego_path

# ==============================
# Routes
# ==============================
@app.route('/register', methods=['POST'])
@with_db_connection
def register(conn, cursor):
    data = request.get_json()
    required_fields = ['email', 'password', 'fullName']
    if not all(field in data for field in required_fields):
        return jsonify({'error': 'Missing required fields'}), 400
    cursor.execute("SELECT id FROM users WHERE email = %s", (data['email'],))
    if cursor.fetchone():
        return jsonify({'error': 'Email already registered'}), 409
    hashed_pw = bcrypt.hashpw(data['password'].encode('utf-8'), bcrypt.gensalt()).decode('utf-8')
    cursor.execute("INSERT INTO users (email, password, full_name) VALUES (%s, %s, %s)",
                   (data['email'], hashed_pw, data['fullName']))
    conn.commit()
    cursor.execute("SELECT * FROM users WHERE email = %s", (data['email'],))
    user = cursor.fetchone()
    session.update({'user_id': user['id'], 'user_email': user['email'], 'full_name': user['full_name'], 'logged_in': True})
    token = create_token(user)
    return jsonify({'message': 'Registration successful', 'user': {'email': user['email'], 'fullName': user['full_name']}, 'token': token}), 201

@app.route('/login', methods=['POST'])
@with_db_connection
def login(conn, cursor):
    data = request.get_json()
    if not data or 'email' not in data or 'password' not in data:
        return jsonify({'error': 'Email and password required'}), 400
    cursor.execute("SELECT * FROM users WHERE email = %s", (data['email'],))
    user = cursor.fetchone()
    if not user or not bcrypt.checkpw(data['password'].encode('utf-8'), user['password'].encode('utf-8')):
        return jsonify({'error': 'Invalid credentials'}), 401
    session.update({'user_id': user['id'], 'user_email': user['email'], 'full_name': user['full_name'], 'logged_in': True})
    token = create_token(user)
    return jsonify({'message': 'Login successful', 'user': {'email': user['email'], 'fullName': user['full_name'], 'id': user['id']}, 'token': token})

@app.route('/logout', methods=['POST'])
def logout():
    session.clear()
    return jsonify({'message': 'Logged out successfully'})

@app.route('/embed', methods=['POST'])
@login_required
@with_db_connection
def embed(current_user=None, conn=None, cursor=None):
    try:
        if 'image' not in request.files or 'data' not in request.form:
            return jsonify({"status": "error", "message": "Image and data required"}), 400
        image_file = request.files['image']
        data = request.form['data']

        filename = secure_filename(image_file.filename)
        original_path = os.path.join(app.config['UPLOAD_FOLDER'], f"secured_{filename}")
        image_file.save(original_path)

        stego_path = embed_data_in_image(original_path, data)

        cursor.execute(
            "INSERT INTO medical_records (user_email, original_image_path, stego_image_path, algorithm, medical_data) VALUES (%s,%s,%s,%s,%s)",
            (current_user['email'], original_path, stego_path, "lsb", json.dumps(data))
        )
        conn.commit()

        download_url = request.host_url.rstrip('/') + f"/uploads/{os.path.basename(stego_path)}"
        return jsonify({"status": "success", "message": "Data embedded successfully",
                        "downloadUrl": download_url})
    except Exception as e:
        app.logger.error(f"Embedding failed: {str(e)}\n{traceback.format_exc()}")
        return jsonify({"status": "error", "message": "Internal server error"}), 500

@app.route('/extract', methods=['POST'])
@login_required
def extract(current_user=None):
    try:
        if 'image' not in request.files:
            return jsonify({"status": "error", "message": "Image required"}), 400
        image_file = request.files['image']
        filename = secure_filename(image_file.filename)
        temp_path = os.path.join(app.config['UPLOAD_FOLDER'], filename)
        image_file.save(temp_path)

        img = Image.open(temp_path).convert("RGB")
        extracted_data = lsb_extract(img)

        structured_output = {"patientName": None, "patientId": None, "age": None,
                             "gender": None, "diagnosis": None, "prescription": None,
                             "doctor": None, "hospital": None, "extractedAt": datetime.utcnow().isoformat(),
                             "raw_text": extracted_data}

        try:
            parsed = json.loads(extracted_data)
            if isinstance(parsed, dict):
                structured_output.update({
                    "patientName": parsed.get("patientName") or parsed.get("name"),
                    "patientId": parsed.get("patientId"),
                    "age": parsed.get("age"),
                    "gender": parsed.get("gender"),
                    "diagnosis": parsed.get("diagnosis"),
                    "prescription": parsed.get("prescription"),
                    "doctor": parsed.get("doctor"),
                    "hospital": parsed.get("hospital"),
                    "full_data": parsed
                })
        except json.JSONDecodeError:
            pass

        extracted_img_path = os.path.join(app.config['UPLOAD_FOLDER'], f"extracted_{filename}")
        img.save(extracted_img_path)

        download_url = request.host_url.rstrip('/') + f"/uploads/{os.path.basename(extracted_img_path)}"

        return jsonify({"status": "success", "message": "Data extracted successfully",
                        "data": structured_output, "downloadUrl": download_url})
    except Exception as e:
        app.logger.error(f"Extraction failed: {str(e)}\n{traceback.format_exc()}")
        return jsonify({"status": "error", "message": "Internal server error"}), 500

@app.route('/uploads/<filename>', methods=['GET'])
def uploaded_file(filename):
    return send_from_directory(app.config['UPLOAD_FOLDER'], filename, as_attachment=True)

# ==============================
# DB Init
# ==============================
def initialize_database():
    tables = [
        """
        CREATE TABLE IF NOT EXISTS users (
            id INT AUTO_INCREMENT PRIMARY KEY,
            email VARCHAR(255) UNIQUE NOT NULL,
            password VARCHAR(255) NOT NULL,
            full_name VARCHAR(255) NOT NULL,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
        """,
        """
        CREATE TABLE IF NOT EXISTS medical_records (
            id INT AUTO_INCREMENT PRIMARY KEY,
            user_email VARCHAR(255) NOT NULL,
            original_image_path VARCHAR(255) NOT NULL,
            stego_image_path VARCHAR(255) NOT NULL,
            algorithm VARCHAR(50) NOT NULL,
            medical_data JSON NOT NULL,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (user_email) REFERENCES users(email) ON DELETE CASCADE
        )
        """
    ]
    conn = db_connection()
    if not conn:
        return False
    try:
        cursor = conn.cursor()
        for table in tables:
            cursor.execute(table)
        conn.commit()
        return True
    except Error as e:
        app.logger.error(f"DB init error: {e}")
        return False
    finally:
        cursor.close()
        if conn.is_connected():
            conn.close()

# ==============================
# Run App
# ==============================
if __name__ == '__main__':
    os.makedirs(app.config['UPLOAD_FOLDER'], exist_ok=True)
    if initialize_database():
        app.run(host='0.0.0.0', port=5000, debug=True)
    else:
        app.logger.error("Failed to start app due to DB init failure")
