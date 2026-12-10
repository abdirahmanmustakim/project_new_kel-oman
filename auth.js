// Mengambil form Register
const registerForm = document.getElementById("registerForm");

// Mengambil elemen password dan tombol mata
const password = document.getElementById("password");
const togglePassword = document.getElementById("togglePassword");

// Menampilkan atau menyembunyikan password
if (togglePassword) {
  togglePassword.addEventListener("click", function () {

    if (password.type === "password") {
      password.type = "text";
    } else {
      password.type = "password";
    }

  });
}

// Mengambil form Login
const loginForm = document.getElementById("loginForm");

// Fungsi mengambil data akun
function ambilDataUser() {
  try {
    const data = localStorage.getItem("users");

    if (data === null) {
      return [];
    }

    const users = JSON.parse(data);

    if (!Array.isArray(users)) {
      return [];
    }

    return users;
  } catch (error) {
    console.error("Gagal mengambil data:", error);
    return [];
  }
}

// Fungsi menampilkan pesan
function tampilkanPesan(pesan, tipe) {
  const authMessage = document.getElementById("authMessage");

  authMessage.textContent = pesan;
  authMessage.className = `auth-message ${tipe}`;
}

// Proses Register
if (registerForm) {
  registerForm.addEventListener("submit", function (event) {
    event.preventDefault();

    // Mengambil nilai input
    const nama = document.getElementById("nama").value.trim();
    const email = document.getElementById("email").value.trim().toLowerCase();
    const password = document.getElementById("password").value;
    const confirmPassword = document.getElementById("confirmPassword").value;

    // Mengambil data user sebelumnya
    const users = ambilDataUser();

    // Validasi nama
    if (nama.length <= 3) {
      tampilkanPesan("Nama minimal 3 karakter.", "error");
      return;
    }

    // Validasi password
    if (password.length < 8) {
      tampilkanPesan("Password minimal 8 karakter.", "error");
      return;
    }

    // Validasi konfirmasi password
    if (password !== confirmPassword) {
      tampilkanPesan("Konfirmasi password tidak cocok.", "error");
      return;
    }

    // Memeriksa email yang sudah terdaftar
    const emailTerdaftar = users.find(function (user) {
      return user.email === email;
    });

    if (emailTerdaftar) {
      tampilkanPesan("Email sudah terdaftar.", "error");
      return;
    }

    // Membuat objek user
    const userBaru = {
      nama: nama,
      email: email,
      password: password,
    };

    // Menyimpan user
    users.push(userBaru);

    localStorage.setItem("users", JSON.stringify(users));

    tampilkanPesan("Registrasi berhasil!", "success");

    registerForm.reset();

    setTimeout(function () {
      window.location.href = "login.html";
    }, 1500);
  });
}

// Proses Login
if (loginForm) {
    loginForm.addEventListener('submit', function(event) {
        event.preventDefault();

        const email = document.getElementById('email').value.trim().toLowerCase();
        const password = document.getElementById('password').value;

        const users = ambilDataUser();

        // Mencari akun berdasarkan email dan password
        const userDitemukan = users.find(function(user) {
            return user.email === email && user.password === password;
        });

        // Jika akun tidak ditemukan
        if (!userDitemukan) {
            tampilkanPesan('Email atau password salah.', 'error');
            return;
        }

        // Menyimpan informasi pengguna yang sedang login
        const dataLogin = {
            nama: userDitemukan.nama,
            email: userDitemukan.email
        };

        localStorage.setItem('loggedInUser', JSON.stringify(dataLogin));

        tampilkanPesan('Login berhasil!', 'success');

        setTimeout(function() {
            window.location.href = 'index.html';
        }, 1000);
    });
}