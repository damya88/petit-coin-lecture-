/* =========================================================
   LOGIN.JS — the log in form. Used by: login.html
   ========================================================= */

const loginForm = document.querySelector("#login-form");
const loginMessage = document.querySelector("#login-message");

loginForm.addEventListener("submit", async event => {
  event.preventDefault();
  loginMessage.textContent = "Signing in…";
  const result = await loginUser(loginForm.elements.email.value, loginForm.elements.password.value);
  if (!result.ok) {
    loginMessage.textContent = result.error;
    return;
  }
  window.location.href = "home.html";
});
