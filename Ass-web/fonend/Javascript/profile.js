let profileEditorUser = null;

function initializeProfileEditor(user) {
  profileEditorUser = user;
  const button = document.getElementById("edit-profile-button");
  const form = document.getElementById("profile-edit-form");
  const nameInput = document.getElementById("profile-edit-name");
  const cancelButton = document.getElementById("cancel-profile-edit");
  const saveButton = document.getElementById("save-profile-edit");
  const message = document.getElementById("profile-edit-message");
  const error = document.getElementById("profile-edit-error");
  if (!button || !form || !nameInput || !cancelButton || !saveButton) return;

  nameInput.value = user.name || "";
  if (form.dataset.initialized) return;
  form.dataset.initialized = "true";

  button.addEventListener("click", () => {
    nameInput.value = profileEditorUser.name || "";
    message.textContent = "";
    error.textContent = "";
    form.hidden = false;
    nameInput.focus();
  });
  cancelButton.addEventListener("click", () => {
    form.hidden = true;
    nameInput.value = profileEditorUser.name || "";
    message.textContent = "";
    error.textContent = "";
  });
  form.addEventListener("submit", async event => {
    event.preventDefault();
    const name = nameInput.value.trim();
    if (name.length < 2 || name.length > 80) {
      error.textContent = "Your display name must be between 2 and 80 characters.";
      nameInput.focus();
      return;
    }
    saveButton.disabled = true;
    message.textContent = "";
    error.textContent = "";
    try {
      profileEditorUser = await window.TasteHubAuth.updateProfile(profileEditorUser, name);
      renderProfile(profileEditorUser);
      form.hidden = true;
      message.textContent = "Your profile has been updated.";
    } catch (exception) {
      console.error("Could not update profile:", exception);
      error.textContent = exception.message || "Your profile could not be updated.";
    } finally {
      saveButton.disabled = false;
    }
  });
}

function renderProfile(user) {
  const content = document.getElementById("profile-content");
  if (!content) return;
  const name = user.name || user.email;
  const profileName = document.getElementById("profile-name");
  const profileEmail = document.getElementById("profile-email");
  const detailName = document.getElementById("profile-detail-name");
  const detailEmail = document.getElementById("profile-detail-email");
  const detailRole = document.getElementById("profile-detail-role");
  const loading = document.getElementById("profile-loading");

  if (profileName) profileName.textContent = name;
  if (profileEmail) profileEmail.textContent = user.email;
  if (detailName) detailName.textContent = name;
  if (detailEmail) detailEmail.textContent = user.email;
  if (detailRole) detailRole.textContent = user.role === "admin" ? "Admin" : "Customer";

  const avatar = document.getElementById("profile-image");
  if (avatar) {
    if (user.picture) {
      const image = document.createElement("img");
      image.src = user.picture;
      image.alt = "";
      avatar.replaceChildren(image);
    } else {
      avatar.textContent = name.trim().split(/\s+/).slice(0, 2)
        .map(part => part[0] || "").join("").toUpperCase();
    }
  }
  content.hidden = false;
  if (loading) loading.hidden = true;
  initializeProfileEditor(user);
}

document.addEventListener("DOMContentLoaded", async () => {
  const user = await window.TasteHubAuth.getSession();
  if (user) renderProfile(user);

  const logoutButton = document.getElementById("logout-button");
  if (!logoutButton) return;
  logoutButton.addEventListener("click", async () => {
    const error = document.getElementById("profile-error");
    logoutButton.disabled = true;
    if (error) error.textContent = "";
    try {
      await fetch(`${window.TasteHubAuth.apiBase}/api/auth/logout`, {
        method: "POST",
        credentials: "include",
        headers: { Accept: "application/json" }
      }).catch(() => null);
      window.TasteHubAuth.logoutLocal();
      window.location.replace("Mainpage.html");
    } catch (exception) {
      console.error("Could not sign out:", exception);
      if (error) error.textContent = exception.message || "Could not sign out.";
      logoutButton.disabled = false;
    }
  });
});
