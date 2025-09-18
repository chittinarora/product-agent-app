import React, { useEffect, useState } from "react";
import ReactMarkdown from "react-markdown";
const API = "http://localhost:8000";

export default function App() {
  const [allProducts, setAllProducts] = useState([]);
  const [products, setProducts] = useState([]);
  const [q, setQ] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [detailProduct, setDetailProduct] = useState(null);
  const [recs, setRecs] = useState([]);
  const [explanation, setExplanation] = useState("");
  const [answer, setAnswer] = useState("");
  const [loadingRecs, setLoadingRecs] = useState(false);
  const [loadingQA, setLoadingQA] = useState(false);

  useEffect(() => {
    fetchProducts();
  }, []);

  async function fetchProducts() {
    try {
      const r = await fetch(`${API}/products`);
      const data = await r.json();
      setAllProducts(data);
      setProducts(data);
    } catch (e) {
      console.error(e);
      alert("Backend not running.");
    }
  }

  const categories = ["all", ...Array.from(new Set(allProducts.map((p) => p.category))).sort()];

  function onSelectCategory(cat) {
    setSelectedCategory(cat);
    setDetailProduct(null);
    setRecs([]);
    setExplanation("");
    setAnswer("");
    if (cat === "all") {
      setProducts(allProducts);
    } else {
      setProducts(allProducts.filter((p) => p.category === cat));
    }
  }

  async function doSearch(e) {
    if (e) e.preventDefault();
    if (!q || q.trim() === "") {
      setProducts(allProducts);
      setSelectedCategory("all");
      return;
    }
    try {
      const r = await fetch(`${API}/search`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ q: q.trim(), limit: 50 }),
      });
      const data = await r.json();
      setProducts((data.results && data.results.length) ? data.results : []);
      setSelectedCategory("all");
      setDetailProduct(null);
      setRecs([]);
      setExplanation("");
      setAnswer("");
    } catch (err) {
      console.error(err);
      alert("Search failed.");
    }
  }

  function openDetail(p) {
    setDetailProduct(p);
    setRecs([]);
    setExplanation("");
    setAnswer("");
  }

  function closeDetail() {
    setDetailProduct(null);
    setRecs([]);
    setExplanation("");
    setAnswer("");
  }

  async function getRecommendations(productId) {
    setLoadingRecs(true);
    setRecs([]);
    setExplanation("");
    try {
      const r = await fetch(`${API}/recommend`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ product_id: productId, top_k: 6 }),
      });
      const data = await r.json();
      setRecs(data.candidates || []);
      setExplanation(data.explanation || "");
    } catch (e) {
      console.error(e);
      alert("Recommendation failed.");
    } finally {
      setLoadingRecs(false);
    }
  }

  async function askProduct(productId) {
    const question = prompt("Ask a question about this product:");
    if (!question) return;
    setLoadingQA(true);
    setAnswer("");
    try {
      const r = await fetch(`${API}/qa`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ q: question, context_ids: [productId] }),
      });
      const data = await r.json();
      if (data && typeof data === "object" && "answer" in data) {
        setAnswer(data.answer || "No answer returned.");
      } else if (typeof data === "string") {
        setAnswer(data);
      } else {
        setAnswer(JSON.stringify(data));
      }
    } catch (e) {
      console.error(e);
      alert("Q&A failed.");
    } finally {
      setLoadingQA(false);
    }
  }

  return (
    <div style={{ fontFamily: "Arial, sans-serif", display: "flex", flexDirection: "column", minHeight: "100vh" }}>
      <header style={{ background: "#2563eb", color: "white", padding: "1rem" }}>
        <h1 style={{ margin: 0 }}>ElectroAgent Store</h1>
      </header>

      <div style={{ padding: "12px", background: "#f4f4f4", borderBottom: "1px solid #e6e6e6" }}>
        <form onSubmit={doSearch} style={{ display: "flex", gap: "8px" }}>
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search electronics..."
            style={{ flex: 1, padding: "8px" }}
          />
          <button type="submit">Search</button>
          <button
            type="button"
            onClick={() => {
              setQ("");
              setProducts(allProducts);
              setSelectedCategory("all");
              setDetailProduct(null);
              setRecs([]);
              setExplanation("");
              setAnswer("");
            }}
          >
            Reset
          </button>
        </form>
      </div>

      <div style={{ display: "flex", flex: 1 }}>
        <aside style={{ width: "220px", borderRight: "1px solid #eee", padding: "1rem", background: "#fafafa" }}>
          <h3 style={{ marginTop: 0 }}>Categories</h3>
          <ul style={{ listStyle: "none", padding: 0 }}>
            {categories.map((cat) => (
              <li key={cat} style={{ marginBottom: "8px" }}>
                <button
                  onClick={() => onSelectCategory(cat)}
                  style={{
                    background: selectedCategory === cat ? "#2563eb" : "transparent",
                    color: selectedCategory === cat ? "white" : "black",
                    border: "none",
                    padding: "6px 10px",
                    textAlign: "left",
                    width: "100%",
                    borderRadius: 4,
                    cursor: "pointer"
                  }}
                >
                  {cat === "all" ? "All" : cat}
                </button>
              </li>
            ))}
          </ul>
        </aside>

        <main style={{ padding: "1rem", flex: 1 }}>
          {selectedCategory !== "all" && (
            <h2 style={{ marginTop: 0, marginBottom: "1rem", textTransform: "capitalize" }}>
              {selectedCategory} Products
            </h2>
          )}

          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))",
              gap: "1rem",
              alignItems: "start",
              minHeight: "60vh"
            }}
          >
            {products.length === 0 && <div style={{ gridColumn: "1/-1" }}>No products found.</div>}
            {products.map((p) => (
              <div key={p.id} style={{ border: "1px solid #ddd", borderRadius: 8, padding: 12, background: "white" }}>
                {/* show images only when viewing "All" */}
                {selectedCategory === "all" && (
                  <img
                    src={p.image || `https://source.unsplash.com/300x200/?${p.category}`}
                    alt={p.name}
                    style={{ width: "100%", height: 140, objectFit: "cover", borderRadius: 6, marginBottom: 8 }}
                  />
                )}
                <h3 style={{ margin: "6px 0" }}>{p.name}</h3>
                <div style={{ color: "#555", minHeight: 40 }}>{p.desc}</div>
                <div style={{ marginTop: 8 }}>
                  <strong>${p.price}</strong> · <span style={{ textTransform: "capitalize" }}>{p.category}</span>
                </div>
                <div style={{ marginTop: 10, display: "flex", gap: 8 }}>
                  <button onClick={() => openDetail(p)}>View</button>
                  <button
                    onClick={() => {
                      setQ(p.name);
                      doSearch();
                    }}
                  >
                    Search similar
                  </button>
                </div>
              </div>
            ))}
          </div>

          {detailProduct && (
            <div
              style={{
                position: "fixed",
                left: 0,
                top: 0,
                right: 0,
                bottom: 0,
                background: "rgba(0,0,0,0.4)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                zIndex: 50,
                padding: 20
              }}
            >
              <div
                style={{
                  width: "90%",
                  maxWidth: 900,
                  background: "white",
                  borderRadius: 8,
                  padding: 16,
                  maxHeight: "90vh",
                  overflowY: "auto"
                }}
              >
                <div style={{ display: "flex", gap: 16 }}>
                  <div style={{ width: 320 }}>
                    <img
                      src={detailProduct.image || `https://source.unsplash.com/500x400/?${detailProduct.category}`}
                      alt={detailProduct.name}
                      style={{ width: "100%", height: 220, objectFit: "cover", borderRadius: 6 }}
                    />
                  </div>
                  <div style={{ flex: 1 }}>
                    <h2 style={{ marginTop: 0 }}>{detailProduct.name}</h2>
                    <p style={{ color: "#444" }}>{detailProduct.desc}</p>
                    <p>
                      <strong>Brand:</strong> {detailProduct.brand || "N/A"} · <strong>Rating:</strong>{" "}
                      {detailProduct.rating || "N/A"}
                    </p>
                    <p>
                      <strong>Price:</strong> ${detailProduct.price} · <strong>Warranty:</strong>{" "}
                      {detailProduct.warranty || "N/A"}
                    </p>

                    <div style={{ marginTop: 12, display: "flex", gap: 8 }}>
                      <button onClick={() => getRecommendations(detailProduct.id)} disabled={loadingRecs}>
                        {loadingRecs ? "Finding..." : "Recommend"}
                      </button>
                      <button onClick={() => askProduct(detailProduct.id)} disabled={loadingQA}>
                        {loadingQA ? "Asking..." : "Ask"}
                      </button>
                      <button onClick={closeDetail}>Close</button>
                    </div>

                    {recs.length > 0 && (
                      <div style={{ marginTop: 16 }}>
                        <h3>Recommendations</h3>
                        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(160px,1fr))", gap: 10 }}>
                          {recs.map((r) => (
                            <div key={r.id} style={{ border: "1px solid #eee", padding: 8, borderRadius: 6, background: "#fafafa" }}>
                              <div style={{ fontWeight: 600 }}>{r.name}</div>
                              <div style={{ color: "#444" }}>${r.price}</div>
                              <div style={{ marginTop: 6 }}>
                                <button
                                  onClick={() => {
                                    const prod = allProducts.find((x) => x.id === r.id);
                                    if (prod) openDetail(prod);
                                  }}
                                >
                                  Open
                                </button>
                              </div>
                            </div>
                          ))}
                        </div>
                        {explanation && (
                          <div style={{ marginTop: 12 }}>
                            <h4>Why</h4>
                            <ReactMarkdown>{explanation}</ReactMarkdown>
                          </div>
                        )}
                      </div>
                    )}

                    {answer && (
                      <div style={{ marginTop: 14 }}>
                        <h4>Answer</h4>
                        <ReactMarkdown>{answer}</ReactMarkdown>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}
        </main>
      </div>

      <footer style={{ padding: 12, textAlign: "center", background: "#fff" }}>
        <small>ElectroAgent Store — demo</small>
      </footer>
    </div>
  );
}
