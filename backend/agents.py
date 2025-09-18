# backend/agents.py
from typing import List, Dict, Any
from utils import call_groq_llm   # absolute import (important!)

class ProductSearchAgent:
    """Search through the in-memory product list"""
    def __init__(self, products: List[Dict[str, Any]]):
        self.products = products

    def search(self, q: str, limit: int = 10):
        ql = q.lower()
        matches = [p for p in self.products if ql in p["name"].lower() or ql in p["category"].lower()]
        return matches[:limit]


class RecommendAgent:
    """Recommend products in the same category + ask LLM for explanation"""
    def __init__(self, products):
        self.products = products

    def recommend_for(self, product_id: str, top_k: int = 4):
        base = next((p for p in self.products if p["id"] == product_id), None)
        if not base:
            return {"candidates": [], "explanation": "Product not found"}

        same_cat = [p for p in self.products if p["category"] == base["category"] and p["id"] != product_id]
        candidates = same_cat[:top_k]

        # Build structured info for candidates
        candidates_text = "\n".join(
            [f"ID: {c['id']} | {c['name']} | Brand: {c.get('brand','N/A')} | Price: ${c['price']} | Warranty: {c.get('warranty','N/A')}"
             for c in candidates]
        )

        prompt = f"""
        The user is viewing: {base['name']} (Category: {base['category']}, Price: ${base['price']}).
        Here are some possible similar products:
        {candidates_text}

        Write a short, user-friendly explanation of why these products are good alternatives or complements.
        Only use the product info provided.
        """
        explanation = call_groq_llm(prompt)
        return {"candidates": candidates, "explanation": explanation}


class QAAgent:
    """Answer user questions about products using structured DB info + LLM"""
    def __init__(self, products):
        self.products = products

    def answer(self, question: str, context_product_ids: List[str] = None):
        ctx_parts = []
        if context_product_ids:
            for pid in context_product_ids:
                p = next((x for x in self.products if x["id"] == pid), None)
                if p:
                    ctx_parts.append(
                        f"ID: {p['id']} | Name: {p['name']} | Brand: {p.get('brand','N/A')} | "
                        f"Category: {p['category']} | Price: ${p['price']} | "
                        f"Warranty: {p.get('warranty','N/A')} | Rating: {p.get('rating','N/A')} | "
                        f"Description: {p['desc']} | Features: {', '.join(p.get('features', []))}"
                    )
        context_text = "\n".join(ctx_parts) if ctx_parts else "No product context provided."

        prompt = f"""
        You are an assistant for an electronics store.
        Use only the product info provided below to answer the user's question.
        If the answer is not in the product info, say 'No information available in the database.'
        
        Product info:
        {context_text}

        Question: {question}
        """
        return call_groq_llm(prompt)
