document.addEventListener("DOMContentLoaded", () => {
  document.querySelectorAll(".dish[data-category]").forEach(card => {
    const dish = getDishFromCard(card);
    if (!dish) return;
    const detailLink = document.createElement("a");
    detailLink.className = "dish-detail-link";
    detailLink.href = `Detailpape.html?id=${encodeURIComponent(dish.id)}`;
    detailLink.dataset.openDish = "";
    detailLink.textContent = "View details →";
    card.append(detailLink);
  });

  const categoryButtons = document.querySelectorAll(".cat");
  const dishes = document.querySelectorAll(".dish[data-category]");
  const searchInput = document.getElementById("dish-search");
  const noResults = document.getElementById("no-results");
  let activeCategory = "all";

  function filterDishes() {
    const query = searchInput ? searchInput.value.trim().toLowerCase() : "";
    let visibleCount = 0;
    dishes.forEach(dish => {
      const matchesCategory = activeCategory === "all" || dish.dataset.category === activeCategory;
      const matchesSearch = !query || (dish.dataset.name || "").toLowerCase().includes(query);
      const visible = matchesCategory && matchesSearch;
      dish.hidden = !visible;
      if (visible) visibleCount++;
    });
    if (noResults) noResults.hidden = visibleCount !== 0;
  }
  categoryButtons.forEach(button => {
    button.addEventListener("click", () => {
      categoryButtons.forEach(item => item.classList.remove("active"));
      button.classList.add("active");
      activeCategory = button.dataset.category;
      filterDishes();
    });
  });
  if (searchInput) searchInput.addEventListener("input", filterDishes);
  updateDishPriceDisplays();
  updateFavoriteUI();
});

//discount 
document.addEventListener("DOMContentLoaded", () => {
  const carousel = document.getElementById("promo-carousel");
  if (!carousel) return;
  const slides = [...carousel.querySelectorAll(".promo-slide")];
  const dots = [...carousel.querySelectorAll(".promo-dot")];
  if (slides.length < 2 || dots.length !== slides.length) return;
  let activeIndex = 0;
  let timer;
  function showSlide(index) {
    activeIndex = (index + slides.length) % slides.length;
    slides.forEach((slide, slideIndex) => {
      const active = slideIndex === activeIndex;
      slide.classList.toggle("active", active);
      slide.setAttribute("aria-hidden", String(!active));
      slide.tabIndex = active ? 0 : -1;
      dots[slideIndex].classList.toggle("active", active);
      dots[slideIndex].setAttribute("aria-pressed", String(active));
    });
  }
  function stopSlideshow() {
    window.clearInterval(timer);
  }
  function startSlideshow() {
    stopSlideshow();
    timer = window.setInterval(() => showSlide(activeIndex + 1), 5000);
  }
  carousel.querySelector(".promo-prev")?.addEventListener("click", () => {
    showSlide(activeIndex - 1);
    startSlideshow();
  });
  carousel.querySelector(".promo-next")?.addEventListener("click", () => {
    showSlide(activeIndex + 1);
    startSlideshow();
  });
  dots.forEach((dot, index) => dot.addEventListener("click", () => {
    showSlide(index);
    startSlideshow();
  }));
  carousel.addEventListener("mouseenter", stopSlideshow);
  carousel.addEventListener("mouseleave", startSlideshow);
  startSlideshow();
});




//
const foodWheel = document.querySelector("#food-wheel");
if (foodWheel) {
  const dishes = [
    ["Beef Lok Lak", "../../../asset/khmerpic/khmerpic/beffloklak.jpg", "#f45e5e"],
    ["Kuy Teav", "../../../asset/khmerpic/khmerpic/kuytev.jpg", "#fc9a63"],
    ["Fish Amok", "../../../asset/khmerpic/khmerpic/ahmok.jpg", "#f56e2e"],
    ["Udon", "../../../asset/khmerpic/japenpic/Udon.jpg", "#94ac20"],
    ["Ramen", "../../../asset/khmerpic/japenpic/Ramen.jpg", "#93ae75"],
    ["Sushi", "../../../asset/khmerpic/japenpic/shusi.jpg", "#f7d297"]
  ];
  const hero = document.querySelector(".foodstop-hero");
  const mainImage = document.querySelector("#food-main-image");
  const dishName = document.querySelector("#food-dish-name");
  let activeIndex = 0;
  let timer;

  foodWheel.innerHTML = dishes.map((dish, index) =>
    `<button type="button" style="--i: ${index}" data-index="${index}" aria-label="Show ${dish[0]}" aria-pressed="false"><img src="${dish[1]}" alt=""></button>`
  ).join("");

  function selectDish(index) {
    activeIndex = (index + dishes.length) % dishes.length;
    const [name, image, color] = dishes[activeIndex];
    if (mainImage) {
      mainImage.src = image;
      mainImage.alt = name;
    }
    if (dishName) dishName.textContent = name;
    if (hero) hero.style.setProperty("--dish-color", color);


    
    foodWheel.style.setProperty("--wheel-turn", String(-activeIndex * 60) + "deg");
    foodWheel.querySelectorAll("button").forEach((button, index) =>
      button.setAttribute("aria-pressed", String(index === activeIndex))
    );
  }
  function startSpin() {
    window.clearInterval(timer);
    timer = window.setInterval(() => selectDish(activeIndex + 1), 3500);
  }
  foodWheel.addEventListener("click", event => {
    const button = event.target.closest("button[data-index]");
    if (!button) return;
    selectDish(Number(button.dataset.index));
    startSpin();
  });
  document.querySelector("#food-prev")?.addEventListener("click", () => {
    selectDish(activeIndex - 1);
    startSpin();
  });
  document.querySelector("#food-next")?.addEventListener("click", () => {
    selectDish(activeIndex + 1);
    startSpin();
  });
  selectDish(0);
  startSpin();
}
