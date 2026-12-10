/* =========================================================
   AUTH.JS — register, log in, log out, protect pages
   Load it FIRST on every page.

   IMPORTANT: this is a front-end DEMO of accounts. Accounts live in this
   browser (localStorage), passwords are hashed with a salt, but there is no
   server. A real product would replace these functions with calls to a
   backend (same function names), which is why everything is in this one file.
   ========================================================= */

const USERS_KEY = "btp-users";      // the list of accounts
const SESSION_KEY = "btp-session";  // the id of the logged-in user

function readUsers() {
  try { return JSON.parse(localStorage.getItem(USERS_KEY)) || []; } catch (error) { return []; }
}
function writeUsers(list) {
  localStorage.setItem(USERS_KEY, JSON.stringify(list));
}

// The logged-in user (or null). Cached for the life of the page.
let userCache;
function currentUser() {
  if (userCache === undefined) {
    const id = localStorage.getItem(SESSION_KEY);
    userCache = readUsers().find(user => user.id === id) || null;
  }
  return userCache;
}
function resetUserCache() { userCache = undefined; }

// Address of a page, from the landing page (root) or from a page inside html/
function pageUrl(name) {
  const inHtmlFolder = window.location.pathname.indexOf("/html/") !== -1;
  if (name === "landing") return inHtmlFolder ? "../index.html" : "index.html";
  return inHtmlFolder ? name : "html/" + name;
}

// Turn a password into a hash (PBKDF2 when the browser allows it)
async function hashPassword(password, salt) {
  if (window.crypto && window.crypto.subtle) {
    const encoder = new TextEncoder();
    const key = await crypto.subtle.importKey("raw", encoder.encode(password), "PBKDF2", false, ["deriveBits"]);
    const bits = await crypto.subtle.deriveBits({ name: "PBKDF2", salt: encoder.encode(salt), iterations: 100000, hash: "SHA-256" }, key, 256);
    return Array.from(new Uint8Array(bits)).map(b => b.toString(16).padStart(2, "0")).join("");
  }
  // Very simple fallback for old browsers (demo only)
  let hash = 0;
  const text = salt + password;
  for (let i = 0; i < text.length; i++) hash = (hash * 31 + text.charCodeAt(i)) | 0;
  return String(hash);
}

function randomSalt() {
  const bytes = new Uint8Array(16);
  (window.crypto || { getRandomValues: list => list.forEach((_, i) => { list[i] = Math.floor(Math.random() * 256); }) }).getRandomValues(bytes);
  return Array.from(bytes).map(b => b.toString(16).padStart(2, "0")).join("");
}

// Create an account and log in. Returns { ok: true } or { ok: false, error }
async function registerUser(name, email, password) {
  email = email.trim().toLowerCase();
  if (!name.trim()) return { ok: false, error: "Please enter your name." };
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { ok: false, error: "Please enter a valid email address." };
  if (password.length < 8) return { ok: false, error: "Your password needs at least 8 characters." };

  const users = readUsers();
  if (users.some(user => user.email === email)) return { ok: false, error: "An account with this email already exists. Try logging in." };

  const salt = randomSalt();
  const user = { id: "u" + Date.now(), name: name.trim(), email, salt, hash: await hashPassword(password, salt), created: new Date().toISOString() };
  users.push(user);
  writeUsers(users);
  localStorage.setItem(SESSION_KEY, user.id);
  resetUserCache();
  return { ok: true };
}

async function loginUser(email, password) {
  email = email.trim().toLowerCase();
  const user = readUsers().find(u => u.email === email);
  if (!user || await hashPassword(password, user.salt) !== user.hash) {
    return { ok: false, error: "Email or password is incorrect." };
  }
  localStorage.setItem(SESSION_KEY, user.id);
  resetUserCache();
  return { ok: true };
}

function logout() {
  localStorage.removeItem(SESSION_KEY);
  window.location.href = pageUrl("landing");
}

// Delete the account and everything saved for it
function deleteAccount() {
  const user = currentUser();
  if (!user) return;
  const prefix = "btp-" + user.id + "-";
  Object.keys(localStorage).filter(key => key.startsWith(prefix)).forEach(key => localStorage.removeItem(key));
  writeUsers(readUsers().filter(u => u.id !== user.id));
  logout();
}

// Page guard, based on <body data-access="...">
//   "private": only for logged-in users (the app)    "guest": only for visitors (landing, login, register)
(function guardPage() {
  const access = document.body.dataset.access;
  if (access === "private" && !currentUser()) window.location.replace(pageUrl("login.html"));
  else if (access === "guest" && currentUser()) window.location.replace(pageUrl("home.html"));
  else document.body.classList.add("is-ready");   // shows the page (hidden by CSS until now)
})();
