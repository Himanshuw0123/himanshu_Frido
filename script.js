// ===== CONFIG =====
const STORE_URL = "https://fridomy.myshopify.com/api/2024-01/graphql.json";
const TOKEN = "fd2c261b0f37c7aa00fb9085526e7ff5";

let mode = "couple";
let products = [];
let activeTag = "";

// ===== MODES =====
const modes = {
  couple: {
    text: "This Valentine's Gift Comfort",
    video: "https://cdn.shopify.com/videos/c/o/v/c102dc6ee2be49fc9935403b43e413bb.mp4",
    tabs: ["Sleep", "Travel", "WFH", "GYM"],
    tagMap: { "Sleep": "sleep", "Travel": "travel", "WFH": "wfh", "GYM": "gym" }
  },
  single: {
    text: "Be Your Own Bae",
    video: "https://cdn.shopify.com/videos/c/o/v/452bedba47694a96a7e5684c79a0eeb3.mp4",
    tabs: ["Mom", "Dad", "BFF", "Kids"],
    tagMap: { "Mom": "mom", "Dad": "dad", "BFF": "bff", "Kids": "kids" }
  }
};

// ===== TOGGLE =====
const toggle = document.getElementById("modeToggle");

toggle.onclick = () => {
  mode = mode === "couple" ? "single" : "couple";
  activeTag = modes[mode].tabs[0];
  toggle.classList.toggle("active");
  updateUI();
};

// ===== UI UPDATE =====
function updateUI() {
  document.body.className = mode;

  const heroText = document.getElementById("heroText");
  heroText.style.opacity = 0;

  setTimeout(() => {
    heroText.innerText = modes[mode].text;
    heroText.style.opacity = 1;
  }, 200);

  const video = document.getElementById("heroVideo");
  video.src = modes[mode].video;
  video.load();
  video.play().catch(() => {});

  renderTabs();
  renderProducts();
}

// ===== FETCH PRODUCTS =====
async function fetchProducts() {
  const query = `{
    products(first: 20) {
      edges {
        node {
          title
          tags
          images(first:1){ edges { node { url } } }
          variants(first:1){
            edges {
              node {
                id
                price { amount }
                compareAtPrice { amount }
              }
            }
          }
        }
      }
    }
  }`;

  try {
    const res = await fetch(STORE_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Shopify-Storefront-Access-Token": TOKEN,
        "Shopify-Storefront-Private-Token": "ruby"
      },
      body: JSON.stringify({ query })
    });

    if (!res.ok) throw new Error("API failed: " + res.status);

    const data = await res.json();

    if (data.errors) throw new Error(data.errors[0].message);

    products = data.data.products.edges.map(p => p.node);

    document.getElementById("loading").style.display = "none";
    renderProducts();

  } catch (err) {
    document.getElementById("loading").innerText = "Error loading products: " + err.message;
    console.error(err);
  }
}

// ===== TABS =====
function renderTabs() {
  const tabs = document.getElementById("tabs");
  tabs.innerHTML = "";

  modes[mode].tabs.forEach(tag => {
    const btn = document.createElement("button");
    btn.innerText = tag;

    if (tag === activeTag) btn.classList.add("active");

    btn.onclick = () => {
      activeTag = tag;
      renderProducts();
      document.querySelectorAll("#tabs button")
        .forEach(b => b.classList.remove("active"));
      btn.classList.add("active");
    };

    tabs.appendChild(btn);
  });
}

// ===== PRODUCTS =====
function renderProducts() {
  const grid = document.getElementById("productGrid");
  grid.innerHTML = "";

  const filterTag = activeTag ? modes[mode].tagMap[activeTag] : null;

  let filtered = filterTag
    ? products.filter(p =>
        p.tags.map(t => t.toLowerCase()).includes(filterTag)
      )
    : products;

  if (filtered.length === 0) {
    grid.innerHTML = `<p style="color:white;margin:20px;font-size:1rem;">No products found for "${activeTag}".</p>`;
    return;
  }

  filtered.forEach(p => {
    const variantEdge = p.variants.edges[0];
    if (!variantEdge) return;

    const variant = variantEdge.node;
    const price = parseFloat(variant.price.amount);

    const compare = (variant.compareAtPrice && variant.compareAtPrice.amount)
      ? parseFloat(variant.compareAtPrice.amount)
      : null;

    const discount = compare && compare > price
      ? Math.round(((compare - price) / compare) * 100)
      : 0;

    const imgUrl = p.images.edges[0]?.node.url || 'https://placehold.co/200x200?text=No+Image';

    const card = document.createElement("div");
    card.className = "card";

    card.innerHTML = `
      ${discount ? `<div class="badge">${discount}% OFF</div>` : ""}
      <img src="${imgUrl}" alt="${p.title}" loading="lazy">
      <h3 style="margin-top:8px;">${p.title}</h3>
      <div class="price">
        ₹${price.toFixed(2)}
        ${compare ? `<span class="old-price">₹${compare.toFixed(2)}</span>` : ""}
      </div>
      <button class="add">Add to Cart</button>
    `;

    card.querySelector(".add").onclick = () => {
      const numericId = variant.id.split("/").pop();
      addToCart(numericId, p.title);
    };

    grid.appendChild(card);
  });
}

// ===== CART =====
async function addToCart(variantId, title) {
  try {
    const res = await fetch('/cart/add.js', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: variantId, quantity: 1 })
    });
    if (res.ok) {
      alert(`"${title}" added to cart!`);
    } else {
      alert("Could not add to cart. Please try from the product page.");
    }
  } catch {
    alert(`[Dev mode] Would add variant ${variantId} to cart.`);
  }
}

// ===== INIT =====
activeTag = modes[mode].tabs[0];
updateUI();
fetchProducts();
