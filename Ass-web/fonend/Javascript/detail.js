const REVIEWS_KEY = "tastehub_reviews";
const NUTRITION_BY_DISH = {
  "terk-kreoung": { calories: 460, protein: 28, carbs: 56, fat: 12, sodium: 850 },
  "kuy-teav": { calories: 420, protein: 24, carbs: 60, fat: 8, sodium: 1050 },
  "beef-lok-lak": { calories: 520, protein: 34, carbs: 48, fat: 19, sodium: 900 },
  "fish-amok": { calories: 410, protein: 31, carbs: 35, fat: 16, sodium: 720 },
  "udon": { calories: 480, protein: 18, carbs: 75, fat: 12, sodium: 1200 },
  "tempura": { calories: 520, protein: 15, carbs: 54, fat: 27, sodium: 900 },
  "takoyaki": { calories: 430, protein: 19, carbs: 48, fat: 18, sodium: 960 },
  "sushi": { calories: 420, protein: 20, carbs: 62, fat: 9, sodium: 780 },
  "ramen": { calories: 650, protein: 28, carbs: 78, fat: 24, sodium: 1600 },
  "chicken-katsu": { calories: 680, protein: 35, carbs: 62, fat: 30, sodium: 1100 },
  "dumplings": { calories: 450, protein: 21, carbs: 52, fat: 17, sodium: 950 },
  "tteokbokki": { calories: 520, protein: 11, carbs: 95, fat: 8, sodium: 1300 },
  "kimbap": { calories: 430, protein: 16, carbs: 64, fat: 12, sodium: 800 },
  "hobakjuk": { calories: 250, protein: 4, carbs: 58, fat: 1, sodium: 160 },
  "gamjatang": { calories: 580, protein: 38, carbs: 30, fat: 34, sodium: 1400 },
  "classic-lemonade": { calories: 130, protein: 0, carbs: 33, fat: 0, sodium: 15 },
  "watermelon-lemonade": { calories: 145, protein: 0, carbs: 36, fat: 0, sodium: 15 },
  "raspberry-lemonade": { calories: 150, protein: 0, carbs: 38, fat: 0, sodium: 10 },
  "peach-lemonade": { calories: 155, protein: 0, carbs: 39, fat: 0, sodium: 10 },
  "passion-fruit-lemonade": { calories: 160, protein: 0, carbs: 40, fat: 0, sodium: 10 },
  "mango-lemonade": { calories: 165, protein: 0, carbs: 42, fat: 0, sodium: 10 },
  "lychee-lemonade": { calories: 158, protein: 0, carbs: 40, fat: 0, sodium: 12 },
  "green-apple-lemonade": { calories: 150, protein: 0, carbs: 38, fat: 0, sodium: 15 }
};

function getDishReviews(dishId) {
  const stored = readJsonStorage(REVIEWS_KEY, {});
  if (!stored || typeof stored !== "object" || Array.isArray(stored)) return [];
  if (!Array.isArray(stored[dishId])) return [];
  return stored[dishId].filter(review =>
    review &&
    Number.isInteger(Number(review.rating)) &&
    Number(review.rating) >= 1 &&
    Number(review.rating) <= 5 &&
    typeof review.text === "string"
  );
}


function renderNutrition(panel, dish) {
  const nutrition = NUTRITION_BY_DISH[dish.id];
  if (!nutrition) {
    const unavailable = document.createElement("p");
    unavailable.className = "muted";
    unavailable.textContent = "Nutrition information is not available for this item.";
    panel.append(unavailable);
    return;
  }
  const list = document.createElement("dl");
  list.className = "nutrition-grid";
  [
    ["Calories", `${nutrition.calories} kcal`],
    ["Protein", `${nutrition.protein} g`],
    ["Carbohydrates", `${nutrition.carbs} g`],
    ["Fat", `${nutrition.fat} g`],
    ["Sodium", `${nutrition.sodium} mg`]
  ].forEach(([label, value]) => {
    const item = document.createElement("div");
    item.className = "nutrition-item";
    const term = document.createElement("dt");
    term.textContent = label;
    const amount = document.createElement("dd");
    amount.textContent = value;
    item.append(term, amount);
    list.append(item);
  });
  panel.append(list);
}

function renderReviews(panel, dish) {
  const reviews = getDishReviews(dish.id);
  if (!reviews.length) {
    const empty = document.createElement("p");
    empty.className = "muted";
    empty.textContent = "No reviews yet.";
    panel.append(empty);
  } else {
    reviews.slice().reverse().forEach(review => {
      const entry = document.createElement("article");
      entry.className = "review-entry";
      const score = document.createElement("strong");
      score.textContent = `★ ${review.rating}/5`;
      const text = document.createElement("p");
      text.textContent = review.text;
      entry.append(score, text);
      panel.append(entry);
    });
  }

  const form = document.createElement("form");
  form.className = "review-form";
  const rating = document.createElement("select");
  rating.id = "review-rating";
  rating.required = true;
  for (let score = 5; score >= 1; score--) {
    const option = document.createElement("option");
    option.value = String(score);
    option.textContent = `${score} out of 5`;
    rating.append(option);
  }
  const text = document.createElement("textarea");
  text.id = "review-text";
  text.minLength = 3;
  text.maxLength = 500;
  text.required = true;
  text.placeholder = "Share what you liked about this item";
  const submit = document.createElement("button");
  submit.className = "btn";
  submit.type = "submit";
  submit.textContent = "Submit review";
  const status = document.createElement("p");
  status.className = "review-status";

  form.append(rating, text, submit, status);
  form.addEventListener("submit", event => {
    event.preventDefault();
    const reviewText = text.value.trim();
    if (reviewText.length < 3) {
      status.textContent = "Write at least 3 characters.";
      text.focus();
      return;
    }
    try {
      const stored = readJsonStorage(REVIEWS_KEY, {});
      if (!stored || typeof stored !== "object" || Array.isArray(stored)) {
        throw new Error("Invalid stored review data.");
      }
      const dishReviews = Array.isArray(stored[dish.id]) ? stored[dish.id] : [];
      dishReviews.push({
        rating: Number(rating.value),
        text: reviewText,
        date: new Date().toISOString()
      });
      stored[dish.id] = dishReviews;
      writeJsonStorage(REVIEWS_KEY, stored);
      renderDetailTab("reviews", dish);
      updateDetailRating(dish);
    } catch (error) {
      console.error("Could not save review:", error);
      status.textContent = "Could not save your review.";
    }
  });
  panel.append(form);
}

function updateDetailRating(dish) {
  const rating = document.getElementById("detail-rating");
  if (!rating) return;
  const reviews = getDishReviews(dish.id);
  if (!reviews.length) {
    rating.textContent = "No reviews yet";
    return;
  }
  const average = reviews.reduce((sum, review) =>
    sum + Number(review.rating), 0
  ) / reviews.length;
  rating.textContent = `★ ${average.toFixed(1)} · ${reviews.length} ${reviews.length === 1 ? "review" : "reviews"}`;
}

function renderDetailTab(tabName, dish) {
  const panel = document.getElementById("detail-tab-body");
  if (!panel) return;
  document.querySelectorAll(".tab[data-detail-tab]").forEach(tab => {
    const active = tab.dataset.detailTab === tabName;
    tab.classList.toggle("active", active);
    tab.setAttribute("aria-selected", String(active));
    tab.tabIndex = active ? 0 : -1;
  });
  panel.replaceChildren();
  if (tabName === "nutrition") {
    renderNutrition(panel, dish);
  } else if (tabName === "reviews") {
    renderReviews(panel, dish);
  } else {
    const description = document.createElement("p");
    description.textContent =
      `Our ${dish.name} is freshly prepared and served as part of our ${dish.category || "international"} menu.`;
    panel.append(description);
  }
}

function renderDishDetails() {
  const name = document.getElementById("detail-name");
  if (!name) return;
  const requestedId = new URLSearchParams(window.location.search).get("id");
  const selected = readJsonStorage("tastehub_selected_dish", null);
  const favorite = requestedId && getFavorites().find(item => item.id === requestedId);
  const dish = selected && (!requestedId || selected.id === requestedId)
    ? selected
    : favorite || null;
  const content = document.getElementById("dish-detail-content");
  const notFound = document.getElementById("dish-not-found");

  if (!dish) {
    if (content) content.hidden = true;
    if (notFound) notFound.hidden = false;
    return;
  }

  document.title = `Yummy KH - ${dish.name}`;
  name.textContent = dish.name;
  const crumb = document.getElementById("detail-crumb");
  const image = document.getElementById("detail-image");
  if (crumb) crumb.textContent = dish.name;
  if (image) {
    image.src = dish.img;
    image.alt = dish.name;
  }
  renderPrice(document.getElementById("detail-price"), dish);

  const discount = document.getElementById("detail-discount");
  const discountPercent = getDiscountPercent(dish);
  if (discount) {
    discount.hidden = !discountPercent;
    discount.textContent = discountPercent
      ? `Limited offer: ${discountPercent}% off. You save $${(dish.price - getUnitPrice(dish)).toFixed(2)} per item.`
      : "";
  }
  const description = document.getElementById("detail-description");
  if (description) {
    description.textContent =
      `Enjoy ${dish.name}, freshly prepared from our ${dish.category || "international"} menu.`;
  }

  document.querySelectorAll(".tab[data-detail-tab]").forEach(tab => {
    if (tab.dataset.detailBound) return;
    tab.dataset.detailBound = "true";
    tab.addEventListener("click", () => renderDetailTab(tab.dataset.detailTab, dish));
  });
  renderDetailTab("description", dish);
  updateDetailRating(dish);

  ["add-to-cart", "detail-favorite"].forEach(id => {
    const button = document.getElementById(id);
    if (!button) return;
    button.dataset.id = dish.id;
    button.dataset.name = dish.name;
    button.dataset.price = dish.price;
    button.dataset.img = dish.img;
  });
  if (content) content.hidden = false;
  if (notFound) notFound.hidden = true;
  updateFavoriteUI();
}
document.addEventListener("DOMContentLoaded", renderDishDetails);
