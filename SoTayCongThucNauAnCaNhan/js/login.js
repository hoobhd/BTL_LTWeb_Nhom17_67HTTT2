import { signInWithEmailAndPassword } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js";
import { auth, isFirebaseConfigured } from "./firebase-config.js";
import { watchAuthState } from "./auth-guard.js";
import { initNavbar } from "./navbar.js";
import { showToast } from "./utils.js";

initNavbar("login.html");

const loginForm = document.getElementById("login-form");
const emailInput = document.getElementById("login-email");
const passwordInput = document.getElementById("login-password");
const errEmail = document.getElementById("err-login-email");
const errPassword = document.getElementById("err-login-password");
const formError = document.getElementById("login-error");
const togglePwBtn = document.getElementById("toggle-login-pw");

const params = new URLSearchParams(window.location.search);
const redirectTarget = params.get("redirect") || "dashboard.html";

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function getAuthErrorMessage(code) {
  switch (code) {
    case "auth/invalid-email":
      return "Định dạng email không hợp lệ.";
    case "auth/user-disabled":
      return "Tài khoản này đã bị vô hiệu hóa.";
    case "auth/user-not-found":
      return "Không tìm thấy tài khoản với email này.";
    case "auth/wrong-password":
      return "Mật khẩu không chính xác.";
    case "auth/invalid-credential":
      return "Email hoặc mật khẩu không chính xác.";
    case "auth/too-many-requests":
      return "Đăng nhập sai quá nhiều lần. Vui lòng thử lại sau ít phút.";
    case "auth/network-request-failed":
      return "Lỗi kết nối mạng. Vui lòng kiểm tra Internet.";
    default:
      return "Đăng nhập thất bại. Vui lòng kiểm tra cấu hình Firebase.";
  }
}

function clearErrors() {
  errEmail.textContent = "";
  errPassword.textContent = "";
  formError.textContent = "";
  emailInput.classList.remove("is-invalid");
  passwordInput.classList.remove("is-invalid");
}

togglePwBtn.addEventListener("click", () => {
  const isHidden = passwordInput.type === "password";
  passwordInput.type = isHidden ? "text" : "password";
  togglePwBtn.textContent = isHidden ? "Ẩn" : "Hiện";
});

watchAuthState((user) => {
  if (user) {
    window.location.replace(redirectTarget);
  }
});

loginForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  clearErrors();

  if (!isFirebaseConfigured) {
    formError.textContent =
      "Chưa điền firebaseConfig trong js/firebase-config.js nên chưa thể xác thực Firebase.";
    return;
  }

  const email = emailInput.value.trim();
  const password = passwordInput.value;
  let valid = true;

  if (!EMAIL_REGEX.test(email)) {
    errEmail.textContent = "Vui lòng nhập email đúng định dạng (vd: ten@gmail.com).";
    emailInput.classList.add("is-invalid");
    valid = false;
  }

  if (password.length < 6) {
    errPassword.textContent = "Mật khẩu phải có ít nhất 6 ký tự.";
    passwordInput.classList.add("is-invalid");
    valid = false;
  }

  if (!valid) return;

  const btn = document.getElementById("login-submit-btn");
  btn.disabled = true;
  btn.textContent = "Đang đăng nhập...";

  try {
    await signInWithEmailAndPassword(auth, email, password);
    showToast("Đăng nhập thành công!", "success");
    window.location.replace(redirectTarget);
  } catch (err) {
    console.error("Lỗi đăng nhập:", err);
    formError.textContent = getAuthErrorMessage(err.code);
    btn.disabled = false;
    btn.textContent = "Đăng nhập";
  }
});