const loginTabs = document.querySelectorAll(".tab");
const loginForm = document.getElementById("auth-form");
const loginSubmit = document.getElementById("submit-btn");
const loginError = document.getElementById("error");
const nameField = document.getElementById("name-field");
const nameInput = document.getElementById("name");
const emailInput = document.getElementById("email");
const passwordInput = document.getElementById("password");
const passwordToggle = document.getElementById("toggle-pass");
const providerHint = document.getElementById("provider-hint");
const googleButton = document.getElementById("google-button-container");
const authTitle = document.getElementById("auth-title");
const authSubtitle = document.getElementById("auth-subtitle");
let loginMode = "login";
let submitting = false;
let googleClientId = "";

async function loadGoogleIdentity() {
  if (window.google?.accounts?.id) return;
  await new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = "https://accounts.google.com/gsi/client";
    script.async = true;
    script.onload = resolve;
    script.onerror = () => reject(new Error("Google sign-in could not be loaded."));
    document.head.appendChild(script);
  });
}


//Note point 
async function handleGoogleCredential(response) {
  if (!response?.credential) {
    showLoginError("Google did not return a sign-in credential.");
    return;
  }
  try {
    const result = await fetch(`${window.TasteHubAuth.apiBase}/api/auth/google`, {
      method: "POST",
      credentials: "include",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify({ credential: response.credential })
    });

    //
    const data = await result.json().catch(() => ({}));
    if (!result.ok) throw new Error(data.error || "Google sign-in could not be verified.");
    if (data.user) window.TasteHubAuth.setSessionLocal(data.user);
    window.location.replace(getReturnPage());
  } catch (error) {
    showLoginError(error.message || "Google sign-in failed.");
  }
}

function renderGoogleButton() {
  if (!window.google?.accounts?.id || !googleClientId || !googleButton) return;
  googleButton.replaceChildren();
  window.google.accounts.id.initialize({
    client_id: googleClientId,
    callback: handleGoogleCredential,
    context: loginMode === "register" ? "signup" : "signin"
  });
  window.google.accounts.id.renderButton(googleButton, {
    type: "icon",
    theme: "outline",
    size: "large"
  });
}

function showLoginError(message) {
  if (loginError) loginError.textContent = message || "";
}
//login success
function getReturnPage() {
  const protectedPages = ["Checkoutpage.html", "Paymentpage.html", "Orderpage.html", "Profilepage.html"];
  const requested = new URLSearchParams(window.location.search).get("next");
  return protectedPages.includes(requested) ? requested : "Mainpage.html";
}
//store user that login success
function setLoginMode(mode) {
  loginMode = mode === "register" ? "register" : "login";
  const registering = loginMode === "register";
  loginTabs.forEach(tab => {
    const active = tab.dataset.tab === loginMode;
    tab.classList.toggle("active", active);
    tab.setAttribute("aria-selected", String(active));
  });
  if (nameField) nameField.hidden = !registering;
  if (nameInput) nameInput.required = registering;
  if (passwordInput) {
    passwordInput.autocomplete = registering ? "new-password" : "current-password";
    passwordInput.placeholder = registering ? "At least 8 characters" : "Your Yummy KH password";
  }
  if (authTitle) authTitle.textContent = registering ? "Create your account" : "Welcome back";
  if (authSubtitle) {
    authSubtitle.textContent = registering
      ? "Create a Yummy KH account."
      : "Use your Yummy KH password.";
  }
  if (loginSubmit && !submitting) {
    loginSubmit.textContent = registering ? "Create account" : "Log in";
  }
  if (googleClientId) renderGoogleButton();
  showLoginError("");
}

loginTabs.forEach(tab => tab.addEventListener("click", () => setLoginMode(tab.dataset.tab)));
passwordToggle?.addEventListener("click", () => {
  if (!passwordInput) return;
  const showing = passwordInput.type === "password";
  passwordInput.type = showing ? "text" : "password";
  passwordToggle.setAttribute("aria-label", showing ? "Hide password" : "Show password");
});

[nameInput, emailInput, passwordInput].forEach(input =>
  input?.addEventListener("input", () => {
    if (loginError?.textContent) showLoginError("");
  })
);

loginForm?.addEventListener("submit", async event => {
  event.preventDefault();
  if (submitting) return;
  const registering = loginMode === "register";
  const name = nameInput?.value.trim() || "";
  const email = emailInput?.value.trim() || "";
  const password = passwordInput?.value || "";

  if (registering && name.length < 2) {
    showLoginError("Please enter your name.");
    nameInput?.focus();
    return;
  }
  if (!email || !emailInput?.checkValidity()) {
    showLoginError("Please enter a valid email address.");
    emailInput?.focus();
    return;
  }
  if (password.length < 8) {
    showLoginError("Your password must be at least 8 characters.");
    passwordInput?.focus();
    return;
  }

  submitting = true;
  if (loginSubmit) {
    loginSubmit.disabled = true;
    loginSubmit.textContent = registering ? "Creating account..." : "Signing in...";
  }

  //send login to backend 
  try {
    const response = await fetch(`${window.TasteHubAuth.apiBase}/api/auth/${registering ? "register" : "login"}`, {
      method: "POST",
      credentials: "include",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify(registering ? { name, email, password } : { email, password })
    });
    //handle backend response
    const result = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(result.error || "Email or password could not be verified.");
    if (result.user) window.TasteHubAuth.setSessionLocal(result.user);
    window.location.replace(getReturnPage());
  } catch (error) {
    if (error instanceof TypeError) {
      try {
        if (registering) window.TasteHubAuth.registerLocal({ name, email, password });
        else window.TasteHubAuth.loginLocal({ email, password });
        window.location.replace(getReturnPage());
        return;
      } catch (localError) {
        showLoginError(localError.message);
      }
    } else {
      showLoginError(error.message);
    }
  } finally {
    submitting = false;
    if (loginSubmit) {
      loginSubmit.disabled = false;
      loginSubmit.textContent = registering ? "Create account" : "Log in";
    }
  }
});

document.addEventListener("DOMContentLoaded", async () => {
  const requestedMode = new URLSearchParams(window.location.search).get("mode");
  setLoginMode(requestedMode === "register" ? "register" : "login");
  if (typeof updateBadge === "function") updateBadge();
  if (typeof updateFavoriteUI === "function") updateFavoriteUI();
  const user = await window.TasteHubAuth.getSession();
  if (user) window.location.replace(getReturnPage());
  try {
    const response = await fetch(`${window.TasteHubAuth.apiBase}/api/config`, {
      credentials: "include",
      headers: { Accept: "application/json" }
    });
    if (!response.ok) throw new Error("Provider configuration unavailable.");
    const config = await response.json();
    if (config.clientId && config.providers?.google) {
      googleClientId = config.clientId;
      await loadGoogleIdentity();
      renderGoogleButton();
      if (providerHint) {
        providerHint.textContent = "Use Google or log in with your Yummy KH account.";
      }
    } else if (providerHint) {
      providerHint.textContent = "Google sign-in is not configured.";
    }
  } catch {
    if (providerHint) {
      providerHint.textContent = "Local accounts are saved in this browser.";
    }
  }
});
