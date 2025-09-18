import os
from dotenv import load_dotenv
from openai import OpenAI

# Load .env file
load_dotenv()

# Read environment variables
GROQ_API_KEY = os.getenv("GROQ_API_KEY")
GROQ_API_URL = os.getenv("GROQ_API_URL", "https://api.groq.com/openai/v1")
GROQ_MODEL = os.getenv("GROQ_MODEL", "openai/gpt-oss-20b")

if not GROQ_API_KEY:
    raise RuntimeError("❌ GROQ_API_KEY is missing. Check backend/.env file.")

# Initialize Groq client
client = OpenAI(
    api_key=GROQ_API_KEY,
    base_url=GROQ_API_URL,
)

def call_groq_llm(prompt: str, max_tokens: int = 512) -> str:
    """Send prompt to Groq model and return the response text."""
    resp = client.chat.completions.create(
        model=GROQ_MODEL,
        messages=[
            {"role": "system", "content": "You are an assistant for an electronics store."},
            {"role": "user", "content": prompt},
        ],
        max_tokens=max_tokens,
        temperature=0.7,
    )
    return resp.choices[0].message.content
