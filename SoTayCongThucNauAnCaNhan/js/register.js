import {
  createUserWithEmailAndPassword,
  updateProfile
} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js";
import {
  doc,
  serverTimestamp,
  setDoc
} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";
import { auth, db, isFirebaseConfigured } from "./firebase-config.js";
import { watchAuthState } from "./auth-guard.js";
import { initNavbar } from "./navbar.js";
import { showToast } from "./utils.js";

initNavbar("register.html");

const registerForm = document.getElementById("register-form");
const nameInput = document.getElementById("reg-name");
const emailInput = document.getElementById("reg-email");
const passwordInput = document.getElementById("reg-password");
const confirmInput = document.getElementById("reg-confirm-password");

const errName = document.getElementById("err-reg-name");
const errEmail = document.getElementById("err-reg-email");
const errPassword = document.getElementById("err-reg-password");
const errConfirm = document.getElementById("err-reg-confirm");
const formError = document.getElementById("register-error");
const togglePwBtn = document.getElementById("toggle-reg-pw");

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function getRegisterErrorMessage(code) {
  switch (code) {
    case "auth/email-already-in-use":
      return "Email này đã được sử dụng cho tài khoản khác.";
    case "auth/invalid-email":
      return "Định dạng email không hợp lệ.";
    case "auth/weak-password":
      return "Mật khẩu quá yếu. Vui lòng dùng ít nhất 6 ký tự.";
    case "auth/operation-not-allowed":
      return "Chức năng đăng ký Email/Password chưa được bật trên Firebase Console.";
    default:
      return "Không thể tạo tài khoản. Vui lòng kiểm tra lại cấu hình Firebase.";
  }
}

function clearErrors() {
  [errName, errEmail, errPassword, errConfirm, formError].forEach((el) => {
    el.textContent = "";
  });
  [nameInput, emailInput, passwordInput, confirmInput].forEach((el) => {
    el.classList.remove("is-invalid");
  });
}

togglePwBtn.addEventListener("click", () => {
  const isHidden = passwordInput.type === "password";
  passwordInput.type = isHidden ? "text" : "password";
  togglePwBtn.textContent = isHidden ? "Ẩn" : "Hiện";
});

watchAuthState((user) => {
  if (user) {
    window.location.replace("dashboard.html");
  }
});

registerForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  clearErrors();

  if (!isFirebaseConfigured) {
    formError.textContent =
      "Chưa điền firebaseConfig trong js/firebase-config.js nên chưa thể đăng ký.";
    return;
  }

  const fullName = nameInput.value.trim();
  const email = emailInput.value.trim();
  const password = passwordInput.value;
  const confirmPassword = confirmInput.value;
  let valid = true;

  if (fullName.length < 2) {
    errName.textContent = "Họ và tên cần tối thiểu 2 ký tự.";
    nameInput.classList.add("is-invalid");
    valid = false;
  }

  if (!EMAIL_REGEX.test(email)) {
    errEmail.textContent = "Định dạng email không hợp lệ.";
    emailInput.classList.add("is-invalid");
    valid = false;
  }

  if (password.length < 6) {
    errPassword.textContent = "Mật khẩu phải có ít nhất 6 ký tự.";
    passwordInput.classList.add("is-invalid");
    valid = false;
  }

  if (confirmPassword !== password || !confirmPassword) {
    errConfirm.textContent = "Mật khẩu xác nhận không khớp.";
    confirmInput.classList.add("is-invalid");
    valid = false;
  }

  if (!valid) return;

  const btn = document.getElementById("register-submit-btn");
  btn.disabled = true;
  btn.textContent = "Đang tạo tài khoản...";

  try {
    const credential = await createUserWithEmailAndPassword(auth, email, password);
    await updateProfile(credential.user, { displayName: fullName });

    await setDoc(doc(db, "users", credential.user.uid), {
      uid: credential.user.uid,
      fullName,
      email,
      cookingLevel: "Mới bắt đầu",
      favoriteCuisine: "",
      bio: "",
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp()
    });

    showToast("Đăng ký tài khoản thành công!", "success");
    window.location.replace("dashboard.html");
  } catch (err) {
    console.error("Lỗi đăng ký:", err);
    formError.textContent = getRegisterErrorMessage(err.code);
    btn.disabled = false;
    btn.textContent = "Đăng ký tài khoản";
  }
});
