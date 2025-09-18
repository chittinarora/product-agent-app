# backend/main.py
from dotenv import load_dotenv
load_dotenv()

from fastapi import FastAPI, HTTPException
from pydantic import BaseModel
from fastapi.middleware.cors import CORSMiddleware

# Import agents using absolute imports
from agents import ProductSearchAgent, RecommendAgent, QAAgent

# --- FastAPI app setup ---
app = FastAPI(title="Electronics Agent Store (Groq-powered)")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "http://127.0.0.1:3000", "*"],  # restrict in production
    allow_methods=["*"],
    allow_headers=["*"],
)

# --- Product data (currently hardcoded, can be moved to loader.py later) ---
PRODUCTS = [
    {"id": "p1", "name": "Aurora Noise-Headphones", "brand": "Aurora", "category": "audio", "price": 129.99,
     "desc": "Over-ear headphones with active noise cancellation and 30h battery life.",
     "warranty": "1 year manufacturer", "rating": 4.5,
     "features": ["Bluetooth 5.2", "ANC", "30h battery", "USB-C fast charging"]},

    {"id": "p2", "name": "Volt UltraSmart 4K TV 55\"", "brand": "Volt", "category": "tv", "price": 599.99,
     "desc": "55-inch Ultra HD Smart TV with HDR10+ and 120Hz refresh rate.",
     "warranty": "2 years manufacturer", "rating": 4.7,
     "features": ["4K UHD", "HDR10+", "Smart OS", "3x HDMI ports", "Dolby Atmos audio"]},

    {"id": "p3", "name": "Swift Pro Laptop 14\"", "brand": "Swift", "category": "laptop", "price": 999.99,
     "desc": "High-performance laptop with Intel i7, 16GB RAM, and 512GB SSD.",
     "warranty": "1 year manufacturer", "rating": 4.6,
     "features": ["Intel i7 12th Gen", "16GB DDR4 RAM", "512GB NVMe SSD", "Backlit keyboard"]},

    {"id": "p4", "name": "PocketGo Wireless Earbuds", "brand": "PocketGo", "category": "audio", "price": 49.99,
     "desc": "Compact true wireless earbuds with 20h total playtime and IPX4 water resistance.",
     "warranty": "6 months limited", "rating": 4.2,
     "features": ["Bluetooth 5.1", "20h battery with case", "Touch controls", "Water resistant"]},

    {"id": "p5", "name": "HomeBeam Projector Mini", "brand": "HomeBeam", "category": "projector", "price": 249.99,
     "desc": "Portable projector with 720p resolution, HDMI input, and wireless screen mirroring.",
     "warranty": "1 year manufacturer", "rating": 4.0,
     "features": ["720p native", "WiFi screen mirroring", "HDMI & USB ports", "Compact size"]},

    {"id": "p6", "name": "Zenith Smartwatch X2", "brand": "Zenith", "category": "wearables", "price": 199.99,
     "desc": "Smartwatch with heart-rate monitoring, GPS, and 7-day battery life.",
     "warranty": "1 year manufacturer", "rating": 4.3,
     "features": ["AMOLED display", "GPS tracking", "Heart rate & SpO2 monitor", "Water resistant 5ATM"]},

    {"id": "p7", "name": "Photon DSLR Camera D500", "brand": "Photon", "category": "camera", "price": 899.99,
     "desc": "Professional DSLR camera with 24.2MP sensor and 4K video recording.",
     "warranty": "2 years manufacturer", "rating": 4.8,
     "features": ["24.2MP sensor", "4K UHD video", "WiFi & Bluetooth", "Interchangeable lenses"]},

    {"id": "p8", "name": "VoltX Gaming Console", "brand": "VoltX", "category": "gaming", "price": 499.99,
     "desc": "Next-gen gaming console with ray tracing and 8K support.",
     "warranty": "1 year manufacturer", "rating": 4.9,
     "features": ["8K gaming", "Ray tracing GPU", "1TB SSD storage", "DualSense controller"]},

    {"id": "p9", "name": "RoboVac CleanMate 3000", "brand": "CleanMate", "category": "smart-home", "price": 299.99,
     "desc": "Smart robotic vacuum cleaner with voice assistant support.",
     "warranty": "1 year manufacturer", "rating": 4.4,
     "features": ["Auto-clean scheduling", "App control", "Voice assistant support", "120 min runtime"]},

    {"id": "p10", "name": "HyperCharge Power Bank 20000mAh", "brand": "HyperCharge", "category": "accessories",
     "price": 39.99, "desc": "High-capacity power bank with 45W fast charging and dual USB-C ports.",
     "warranty": "6 months manufacturer", "rating": 4.5,
     "features": ["20000mAh", "45W PD fast charging", "Dual USB-C", "LED charge indicator"]},

    {"id": "p11", "name": "EchoStream Bluetooth Speaker", "brand": "EchoStream", "category": "audio", "price": 89.99,
     "desc": "Portable Bluetooth speaker with 360° sound and waterproof design.",
     "warranty": "1 year manufacturer", "rating": 4.3,
     "features": ["360° stereo sound", "Waterproof IP67", "12h battery", "Voice assistant compatible"]},

    {"id": "p12", "name": "AeroDrone X7 Quadcopter", "brand": "AeroTech", "category": "drone", "price": 699.99,
     "desc": "Advanced drone with 4K camera, GPS stabilization, and 30-minute flight time.",
     "warranty": "1 year manufacturer", "rating": 4.6,
     "features": ["4K UHD camera", "GPS stabilization", "Obstacle avoidance", "30 min flight time"]},
]

# --- Agents setup ---
search_agent = ProductSearchAgent(PRODUCTS)
recommend_agent = RecommendAgent(PRODUCTS)
qa_agent = QAAgent(PRODUCTS)

# --- Request schemas ---
class SearchRequest(BaseModel):
    q: str
    limit: int = 8

class RecommendRequest(BaseModel):
    product_id: str
    top_k: int = 4

class QARequest(BaseModel):
    q: str
    context_ids: list = []

# --- Endpoints ---
@app.get("/products")
def list_products():
    return PRODUCTS

@app.post("/search")
def search(req: SearchRequest):
    return {"results": search_agent.search(req.q, req.limit)}

@app.post("/recommend")
def recommend(req: RecommendRequest):
    return recommend_agent.recommend_for(req.product_id, req.top_k)

@app.post("/qa")
def qa(req: QARequest):
    try:
        ans = qa_agent.answer(req.q, req.context_ids)
        return {"answer": ans}
    except Exception as e:
        # ✅ FIXED: removed stray comma
        raise HTTPException(status_code=500, detail=str(e))
