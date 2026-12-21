function renderFavorites() {
  const list = document.getElementById("favorite-items");
  const empty = document.getElementById("favorites-empty");
  if (!list) return;
  const favorites = getFavorites();
  list.replaceChildren();
  if (empty) empty.hidden = favorites.length > 0;

  favorites.forEach(dish => {
    const card = document.createElement("article");
    card.className = "dish card";
    card.dataset.category = dish.category || "";
    card.dataset.name = dish.name;

    const favoriteButton = document.createElement("button");
    favoriteButton.className = "favorite-toggle";
    favoriteButton.type = "button";
    favoriteButton.dataset.favorite = "";
    favoriteButton.dataset.id = dish.id;
    favoriteButton.dataset.name = dish.name;
    favoriteButton.dataset.price = dish.price;
    favoriteButton.dataset.img = dish.img;
    favoriteButton.textContent = "♥";
    favoriteButton.setAttribute("aria-pressed", "true");
    favoriteButton.setAttribute("aria-label", `Remove ${dish.name} from favorites`);
    card.append(favoriteButton);
    //go to detail HMTL
    const detailUrl = `Detailpape.html?id=${encodeURIComponent(dish.id)}`;
    const imageLink = document.createElement("a");
    imageLink.href = detailUrl;
    imageLink.dataset.openDish = "";
    const image = document.createElement("img");
    image.src = dish.img;
    image.alt = dish.name;
    imageLink.append(image);
    card.append(imageLink);

    const title = document.createElement("h3");
    const titleLink = document.createElement("a");
    //go to detailink
    titleLink.href = detailUrl;
    titleLink.dataset.openDish = "";
    titleLink.textContent = dish.name;
    title.append(titleLink);
    card.append(title);

    const category = document.createElement("p");
    category.className = "muted";
    category.textContent = dish.category ? `${dish.category} cuisine` : "Favorite dish";
    card.append(category);

    const bottom = document.createElement("div");
    bottom.className = "dish-bottom";
    const price = document.createElement("span");
    price.className = "price";
    renderPrice(price, dish);
    bottom.append(price);

    const addButton = document.createElement("button");
    addButton.className = "btn";
    addButton.type = "button";
    addButton.dataset.add = "";
    addButton.dataset.id = dish.id;
    addButton.dataset.name = dish.name;
    addButton.dataset.price = dish.price;
    addButton.dataset.img = dish.img;
    addButton.textContent = "+ Add";
    bottom.append(addButton);
    card.append(bottom);
    list.append(card);
  });
  updateFavoriteUI();
  updateDishPriceDisplays();
}
document.addEventListener("DOMContentLoaded", renderFavorites);
