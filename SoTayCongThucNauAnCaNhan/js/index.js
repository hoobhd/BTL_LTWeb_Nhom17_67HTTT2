import {
  collection,
  getDocs,
  query,
  where
} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";
import { db, isFirebaseConfigured } from "./firebase-config.js";
import { watchAuthState } from "./auth-guard.js";
import { initNavbar } from "./navbar.js";
import { searchMealDbRecipes } from "./mealdb-api.js";
import { buildFavoriteKey, getFavorites } from "./favorites-service.js";
import { bindRecipeCardFavorites, renderRecipeCardHtml } from "./recipe-card.js";
import { escapeHtml } from "./utils.js";

initNavbar("index.html");

const container = document.getElementById("home-recipes-container");
const heroSearchForm = document.getElementById("hero-search-form");
const heroSearchInput = document.getElementById("hero-search-input");
const homeFilterInput = document.getElementById("home-filter-input");

let currentUser = null;
let featuredRecipes = [];
const favoriteKeysSet = new Set();

function renderFeatured(list) {
  if (!list.length) {
    container.innerHTML = `
      <div class="state-box">
        <div class="state-icon">🍲</div>
        <h3 style="margin: 0 0 0.4rem">Không tìm thấy món ăn phù hợp</h3>
        <p class="page-subtitle" style="margin-bottom: 1rem">
          Hãy thử từ khóa khác hoặc mở trang Khám phá để tìm kiếm toàn bộ kho món ăn.
        </p>
        <a href="explore.html" class="btn btn-primary">Mở trang Khám phá</a>
      </div>
    `;
    return;
  }

  container.innerHTML = `
    <div class="recipe-grid">
      ${list.map((r) => renderRecipeCardHtml(r, favoriteKeysSet)).join("")}
    </div>
  `;
}

async function syncFavorites(user) {
  favoriteKeysSet.clear();
  try {
    const items = await getFavorites(user);
    items.forEach((item) => {
      favoriteKeysSet.add(buildFavoriteKey(item.source || "firestore", item.recipeId));
    });
  } catch (err) {
    console.warn("Không thể đồng bộ favorites:", err);
  }
}

async function loadFeaturedRecipes() {
  const firestorePromise = isFirebaseConfigured
    ? getDocs(query(collection(db, "recipes"), where("isPublic", "==", true)))
        .then((snap) => {
          const rows = [];
          snap.forEach((docSnap) => {
            rows.push({ id: docSnap.id, source: "firestore", ...docSnap.data() });
          });
          return rows;
        })
        .catch(() => [])
    : Promise.resolve([]);

  const mealDbPromise = searchMealDbRecipes("a")
    .then((meals) => meals.slice(0, 6))
    .catch(() => []);

  try {
    const [firestoreRecipes, mealDbRecipes] = await Promise.all([
      firestorePromise,
      mealDbPromise
    ]);

    featuredRecipes = [...firestoreRecipes.slice(0, 3), ...mealDbRecipes].slice(0, 6);
    renderFeatured(featuredRecipes);
  } catch (err) {
    console.error(err);
    container.innerHTML = `
      <div class="state-box">
        <div class="state-icon">⚠️</div>
        <h3 style="margin: 0 0 0.4rem">Không thể tải công thức nổi bật</h3>
        <p class="page-subtitle">${escapeHtml(err.message)}</p>
      </div>
    `;
  }
}

heroSearchForm.addEventListener("submit", (e) => {
  e.preventDefault();
  const q = heroSearchInput.value.trim();
  window.location.href = q ? `explore.html?q=${encodeURIComponent(q)}` : "explore.html";
});

homeFilterInput.addEventListener("input", () => {
  const kw = homeFilterInput.value.trim().toLowerCase();
  if (!kw) {
    renderFeatured(featuredRecipes);
    return;
  }
  const filtered = featuredRecipes.filter((r) => {
    const inTitle = String(r.title || "").toLowerCase().includes(kw);
    const inTags = Array.isArray(r.tags) && r.tags.some((t) => String(t).toLowerCase().includes(kw));
    const inCat = String(r.category || "").toLowerCase().includes(kw);
    return inTitle || inTags || inCat;
  });
  renderFeatured(filtered);
});

bindRecipeCardFavorites(
  container,
  () => featuredRecipes,
  () => currentUser,
  favoriteKeysSet
);

watchAuthState(async (user) => {
  currentUser = user;
  await syncFavorites(user);
  if (featuredRecipes.length > 0) {
    renderFeatured(featuredRecipes);
  }
});

loadFeaturedRecipes();