const $ = s => document.querySelector(s);
// =========================
// DARK MODE
// =========================

const themeToggle = $("#themeToggle");

// Mengambil tema yang tersimpan
let currentTheme = localStorage.getItem("theme") || "light";

// Menerapkan tema
function applyTheme(theme) {
    document.documentElement.setAttribute("data-theme", theme);

    currentTheme = theme;

    themeToggle.textContent = theme === "dark" ? "☀️" : "🌙";

    localStorage.setItem("theme", theme);
}

// Mengganti tema ketika tombol diklik
themeToggle.addEventListener("click", () => {
    const newTheme = currentTheme === "light" ? "dark" : "light";

    applyTheme(newTheme);
});

// Menerapkan tema saat website dibuka
applyTheme(currentTheme);

const today = () => new Date().toISOString().slice(0,10);
const id = prefix => `${prefix}-${Date.now()}-${Math.random().toString(16).slice(2,6)}`;
const safe = value => String(value ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const fmt = value => value ? new Date(value+"T00:00:00").toLocaleDateString("id-ID",{day:"2-digit",month:"short",year:"numeric"}) : "-";
const KEY = "libra-library-data";
const seed = {
  categories:[{id:"c1",name:"Teknologi"},{id:"c2",name:"Pendidikan"},{id:"c3",name:"Novel"},{id:"c4",name:"Sejarah"},{id:"c5",name:"Sains"},{id:"c6",name:"Bisnis"}],
  books:[
    {id:"b1",title:"Dasar-Dasar Pemrograman Web",author:"R. Setiawan",publisher:"Informatika",year:2023,isbn:"978-602-111-001",categoryId:"c1",stock:5},
    {id:"b2",title:"Belajar JavaScript Modern",author:"A. Pratama",publisher:"Media Kita",year:2024,isbn:"978-602-111-002",categoryId:"c1",stock:3},
    {id:"b3",title:"Strategi Belajar Efektif",author:"D. Lestari",publisher:"Edu Press",year:2022,isbn:"978-602-111-003",categoryId:"c2",stock:4},
    {id:"b4",title:"Senja di Ujung Kota",author:"N. Rahma",publisher:"Pustaka Rasa",year:2021,isbn:"978-602-111-004",categoryId:"c3",stock:2}
  ],
  members:[
    {id:"m1",code:"AGT-001",name:"Abdirahman",email:"abdirahman@example.com",phone:"081234567890",joined:today()},
    {id:"m2",code:"AGT-002",name:"Rizky Pratama",email:"rizky@example.com",phone:"081298765432",joined:today()},
    {id:"m3",code:"AGT-003",name:"Siti Amelia",email:"siti@example.com",phone:"082112223333",joined:today()}
  ],
  transactions:[]
};
function loadData(){
  try { const raw=localStorage.getItem(KEY); return raw?JSON.parse(raw):structuredClone(seed); }
  catch(e){ console.error(e); return structuredClone(seed); }
}
// Pengaturan pagination buku
let currentBookPage = 1;
const booksPerPage = 5;
let db=loadData(), modalAction=null;
if(!localStorage.getItem(KEY)) localStorage.setItem(KEY,JSON.stringify(db));
function save(){localStorage.setItem(KEY,JSON.stringify(db));renderAll();}
function toast(message,error=false){const el=document.createElement("div");el.className="toast"+(error?" error":"");el.textContent=message;$("#toasts").append(el);setTimeout(()=>el.remove(),2600);}
function catName(catId){return db.categories.find(c=>c.id===catId)?.name||"Kategori dihapus";}
function bookName(bookId){return db.books.find(b=>b.id===bookId)?.title||"Buku dihapus";}
function memberName(memberId){return db.members.find(m=>m.id===memberId)?.name||"Anggota dihapus";}
function borrowed(bookId){return db.transactions.filter(t=>t.bookId===bookId&&t.status==="borrowed").length;}
function available(book){return Math.max(0,Number(book.stock)-borrowed(book.id));}
function late(t){return t.status==="borrowed"&&t.dueDate<today();}
function badge(t){return t.status==="returned"?'<span class="pill green">Dikembalikan</span>':late(t)?'<span class="pill red">Terlambat</span>':'<span class="pill orange">Dipinjam</span>';}

function renderAll(){renderDashboard();renderAdministrator();renderBooks();renderCategories();renderMembers();renderBorrow();renderHistory();fillSelects();}
function renderDashboard(){
  const total=db.books.reduce((n,b)=>n+Number(b.stock),0),out=db.transactions.filter(t=>t.status==="borrowed").length;
  $("#statBooks").textContent=total;$("#statAvailable").textContent=total-out;$("#statBorrowed").textContent=out;$("#statMembers").textContent=db.members.length;
  const recent=[...db.transactions].sort((a,b)=>b.createdAt-a.createdAt).slice(0,5);
  $("#recentRows").innerHTML=recent.length?recent.map(t=>`<tr><td>${safe(memberName(t.memberId))}</td><td>${safe(bookName(t.bookId))}</td><td>${fmt(t.borrowDate)}</td><td>${badge(t)}</td></tr>`).join(""):'<tr><td colspan="4">Belum ada transaksi.</td></tr>';
  $("#categorySummary").innerHTML=db.categories.map(c=>`<div class="summary-row"><span>${safe(c.name)}</span><b>${db.books.filter(b=>b.categoryId===c.id).length} buku</b></div>`).join("")||"Belum ada kategori.";
}

function renderAdministrator(){
  const totalBooks=db.books.reduce((total,book)=>total+Number(book.stock||0),0);
  const activeLoans=db.transactions.filter(transaction=>transaction.status==="borrowed");
  const lateLoans=activeLoans.filter(transaction=>transaction.dueDate<today());

  $("#adminStatBooks").textContent=totalBooks;
  $("#adminStatMembers").textContent=db.members.length;
  $("#adminStatActive").textContent=activeLoans.length;
  $("#adminStatLate").textContent=lateLoans.length;

  // Siapkan enam bulan terakhir, termasuk bulan saat ini.
  const months=[];
  const now=new Date();
  for(let offset=5;offset>=0;offset--){
    const date=new Date(now.getFullYear(),now.getMonth()-offset,1);
    const key=`${date.getFullYear()}-${String(date.getMonth()+1).padStart(2,"0")}`;
    months.push({
      key,
      label:date.toLocaleDateString("id-ID",{month:"short",year:"numeric"}),
      count:0
    });
  }

  const monthCounts=new Map(months.map(month=>[month.key,month]));
  db.transactions.forEach(transaction=>{
    const borrowDate=transaction.borrowDate || (transaction.createdAt ? new Date(transaction.createdAt).toISOString().slice(0,10) : "");
    if(!borrowDate)return;
    const date=new Date(`${borrowDate}T00:00:00`);
    if(Number.isNaN(date.getTime()))return;
    const key=`${date.getFullYear()}-${String(date.getMonth()+1).padStart(2,"0")}`;
    const month=monthCounts.get(key);
    if(month)month.count++;
  });

  const highestCount=Math.max(1,...months.map(month=>month.count));
  $("#monthlyBorrowChart").innerHTML=months.map(month=>{
    const height=month.count===0?3:Math.max(8,(month.count/highestCount)*100);
    return `<div class="month-column">
      <span class="month-value">${month.count}</span>
      <div class="month-track"><div class="month-bar" style="height:${height}%"></div></div>
      <span class="month-label">${safe(month.label)}</span>
    </div>`;
  }).join("");
}

function renderBooks() {
  const q = $("#bookSearch").value.toLowerCase();
  const cat = $("#bookCategoryFilter").value;
  const availability = $("#bookAvailability").value;
  const sort = $("#bookSort").value;

  // Filter data buku
  let list = db.books.filter(b =>
    (`${b.title} ${b.author} ${b.isbn}`.toLowerCase().includes(q)) &&
    (!cat || b.categoryId === cat)
  );

  if (availability === "yes") {
    list = list.filter(b => available(b) > 0);
  }

  if (availability === "no") {
    list = list.filter(b => available(b) === 0);
  }

  // Sorting data buku
  if (sort === "az") {
    list.sort((a, b) => a.title.localeCompare(b.title));
  }

  if (sort === "year") {
    list.sort((a, b) => b.year - a.year);
  }

  if (sort === "new") {
    list.sort((a, b) => b.id.localeCompare(a.id));
  }

  // Menghitung jumlah halaman
  const totalPages = Math.ceil(list.length / booksPerPage);

  // Menjaga halaman tetap valid
  if (currentBookPage > totalPages) {
    currentBookPage = Math.max(1, totalPages);
  }

  // Menentukan data yang ditampilkan
  const startIndex = (currentBookPage - 1) * booksPerPage;
  const endIndex = startIndex + booksPerPage;

  const paginatedBooks = list.slice(startIndex, endIndex);

  // Menampilkan buku ke tabel
  $("#booksRows").innerHTML = paginatedBooks.map(b => `
    <tr>
      <td>
        <b>${safe(b.title)}</b><br>
        <small>${safe(b.author)} · ${safe(b.publisher)}</small>
      </td>
      <td>${safe(b.isbn)}</td>
      <td>${safe(catName(b.categoryId))}</td>
      <td>${safe(b.year)}</td>
      <td>
        <span class="pill ${available(b) > 0 ? "green" : "red"}">
          ${available(b)} / ${b.stock}
        </span>
      </td>
      <td class="actions">
        <button class="action" data-action="edit-book" data-id="${b.id}">
          Edit
        </button>
        <button class="action delete" data-action="delete-book" data-id="${b.id}">
          Hapus
        </button>
      </td>
    </tr>
  `).join("");

  // Menampilkan pesan jika data kosong
  $("#booksEmpty").classList.toggle("hidden", list.length > 0);

  // Menampilkan tombol pagination
  renderBookPagination(list.length, totalPages);
}

function renderBookPagination(totalBooks, totalPages) {
  const pagination = $("#bookPagination");

  if (totalPages <= 1) {
    pagination.innerHTML = "";
    return;
  }

  const start = (currentBookPage - 1) * booksPerPage + 1;
  const end = Math.min(currentBookPage * booksPerPage, totalBooks);

  let buttons = `
    <button
      class="page-btn"
      data-page="${currentBookPage - 1}"
      ${currentBookPage === 1 ? "disabled" : ""}
    >
      &laquo;
    </button>
  `;

  for (let i = 1; i <= totalPages; i++) {
    buttons += `
      <button
        class="page-btn ${i === currentBookPage ? "active" : ""}"
        data-page="${i}"
      >
        ${i}
      </button>
    `;
  }

  buttons += `
    <button
      class="page-btn"
      data-page="${currentBookPage + 1}"
      ${currentBookPage === totalPages ? "disabled" : ""}
    >
      &raquo;
    </button>
  `;

  pagination.innerHTML = `
    <span class="pagination-info">
      Menampilkan ${start}–${end} dari ${totalBooks} buku
    </span>

    <div class="pagination-buttons">
      ${buttons}
    </div>
  `;
}

function renderCategories(){
  $("#categoryCards").innerHTML=db.categories.map(c=>`<article class="category-card"><h3>${safe(c.name)}</h3><p>${db.books.filter(b=>b.categoryId===c.id).length} judul buku</p><div class="category-actions"><span class="pill gray">Kategori</span><div><button class="action" data-action="edit-category" data-id="${c.id}">Edit</button><button class="action delete" data-action="delete-category" data-id="${c.id}">Hapus</button></div></div></article>`).join("")||'<article class="panel">Belum ada kategori.</article>';
}
function renderMembers(){
  const q=$("#memberSearch").value.toLowerCase(),list=db.members.filter(m=>`${m.name} ${m.code} ${m.email}`.toLowerCase().includes(q));
  $("#membersRows").innerHTML=list.map(m=>`<tr><td><b>${safe(m.name)}</b></td><td>${safe(m.code)}</td><td>${safe(m.email)}</td><td>${safe(m.phone)}</td><td>${fmt(m.joined)}</td><td class="actions"><button class="action" data-action="edit-member" data-id="${m.id}">Edit</button><button class="action delete" data-action="delete-member" data-id="${m.id}">Hapus</button></td></tr>`).join("");
  $("#membersEmpty").classList.toggle("hidden",list.length>0);
}
function renderBorrow(){
  const active=db.transactions.filter(t=>t.status==="borrowed").sort((a,b)=>a.dueDate.localeCompare(b.dueDate));
  $("#activeLoans").innerHTML=active.length?active.map(t=>`<div class="loan-item"><div class="loan-top"><strong>${safe(bookName(t.bookId))}</strong>${badge(t)}</div><small>${safe(memberName(t.memberId))} · Batas: ${fmt(t.dueDate)}</small><button class="action" data-action="return" data-id="${t.id}">Proses Pengembalian</button></div>`).join(""):'<p class="empty">Tidak ada peminjaman aktif.</p>';
}
function renderHistory(){
  const q=$("#historySearch").value.toLowerCase(),status=$("#historyStatus").value;
  const list=[...db.transactions].filter(t=>(`${memberName(t.memberId)} ${bookName(t.bookId)}`.toLowerCase().includes(q))&&(!status||t.status===status)).sort((a,b)=>b.createdAt-a.createdAt);
  $("#historyRows").innerHTML=list.map(t=>`<tr><td>${safe(memberName(t.memberId))}</td><td>${safe(bookName(t.bookId))}</td><td>${fmt(t.borrowDate)}</td><td>${fmt(t.dueDate)}</td><td>${fmt(t.returnDate)}</td><td>${badge(t)}</td></tr>`).join("");
  $("#historyEmpty").classList.toggle("hidden",list.length>0);
}
function fillSelects(){
  const cat=$("#bookCategoryFilter"),old=cat.value;
  cat.innerHTML='<option value="">Semua kategori</option>'+db.categories.map(c=>`<option value="${c.id}">${safe(c.name)}</option>`).join("");cat.value=old;
  const member=$("#borrowMember"),oldM=member.value;
  member.innerHTML='<option value="">Pilih anggota</option>'+db.members.map(m=>`<option value="${m.id}">${safe(m.name)} (${safe(m.code)})</option>`).join("");member.value=oldM;
  const book=$("#borrowBook"),oldB=book.value;
  book.innerHTML='<option value="">Pilih buku tersedia</option>'+db.books.filter(b=>available(b)>0).map(b=>`<option value="${b.id}">${safe(b.title)} — stok ${available(b)}</option>`).join("");book.value=oldB;
}
function showPage(name){
  document.querySelectorAll(".page").forEach(p=>p.classList.toggle("active",p.id===name));
  document.querySelectorAll(".nav").forEach(b=>b.classList.toggle("active",b.dataset.page===name));
  const titles={dashboard:"Dashboard",administrator:"Administrator",books:"Data Buku",categories:"Kategori Buku",members:"Data Anggota",borrow:"Peminjaman Buku",history:"Riwayat Transaksi"};
  $("#pageTitle").textContent=titles[name]||"Dashboard";$("#sidebar").classList.remove("open");
}
function openModal(title,fields,action){
  modalAction=action;$("#modalTitle").textContent=title;$("#modalFields").innerHTML=fields;$("#modal").classList.remove("hidden");
}
function closeModal(){$("#modal").classList.add("hidden");$("#modalForm").reset();modalAction=null;}
function field(label,name,value="",type="text",required=true,extra=""){
  return `<label>${label}<input name="${name}" type="${type}" value="${safe(value)}" ${required?"required":""} ${extra}></label>`;
}
function categoryOptions(selected=""){
  return db.categories.map(c=>`<option value="${c.id}" ${c.id===selected?"selected":""}>${safe(c.name)}</option>`).join("");
}
function startBookEdit(book=null){
  if(!db.categories.length)return toast("Tambahkan kategori terlebih dahulu.",true);
  const b=book||{};
  openModal(book?"Edit Buku":"Tambah Buku",`
    ${field("Judul Buku","title",b.title||"","text",true,'class="full-field"')}
    ${field("Penulis","author",b.author||"")}
    ${field("Penerbit","publisher",b.publisher||"")}
    ${field("Tahun Terbit","year",b.year||new Date().getFullYear(),"number",true,'min="1000" max="2100"')}
    ${field("ISBN / Kode Buku","isbn",b.isbn||"")}
    <label>Kategori<select name="categoryId" required>${categoryOptions(b.categoryId||"")}</select></label>
    ${field("Jumlah Stok","stock",b.stock??1,"number",true,'min="0"')}
  `,data=>{
    const duplicate=db.books.find(x=>x.isbn.toLowerCase()===data.isbn.toLowerCase()&&x.id!==b.id);
    if(duplicate)throw Error("ISBN atau kode buku sudah digunakan.");
    const item={...data,year:Number(data.year),stock:Number(data.stock)};
    if(book)Object.assign(book,item);else db.books.push({id:id("book"),...item});
    save();toast(book?"Buku berhasil diperbarui.":"Buku berhasil ditambahkan.");
  });
}
function startMemberEdit(member=null){
  const m=member||{};
  openModal(member?"Edit Anggota":"Tambah Anggota",`
    ${field("Nama Lengkap","name",m.name||"","text",true,'class="full-field"')}
    ${field("ID Anggota","code",m.code||"AGT-"+String(db.members.length+1).padStart(3,"0"))}
    ${field("Email","email",m.email||"","email")}
    ${field("Nomor Telepon","phone",m.phone||"")}
  `,data=>{
    if(db.members.some(x=>x.code.toLowerCase()===data.code.toLowerCase()&&x.id!==m.id))throw Error("ID anggota sudah digunakan.");
    if(member)Object.assign(member,data);else db.members.push({id:id("member"),...data,joined:today()});
    save();toast(member?"Data anggota diperbarui.":"Anggota berhasil ditambahkan.");
  });
}
function startCategoryEdit(category=null){
  const c=category||{};
  openModal(category?"Edit Kategori":"Tambah Kategori",field("Nama Kategori","name",c.name||"","text",true,'class="full-field"'),data=>{
    if(db.categories.some(x=>x.name.toLowerCase()===data.name.toLowerCase()&&x.id!==c.id))throw Error("Kategori sudah tersedia.");
    if(category)Object.assign(c,data);else db.categories.push({id:id("cat"),...data});
    save();toast(category?"Kategori diperbarui.":"Kategori ditambahkan.");
  });
}

document.querySelectorAll(".nav").forEach(btn=>btn.addEventListener("click",()=>showPage(btn.dataset.page)));
document.querySelectorAll("[data-go]").forEach(btn=>btn.addEventListener("click",()=>showPage(btn.dataset.go)));
$("#menuToggle").addEventListener("click",()=>$("#sidebar").classList.toggle("open"));
$("#today").textContent=new Date().toLocaleDateString("id-ID",{weekday:"long",day:"numeric",month:"long",year:"numeric"});
$("#addBook").addEventListener("click",()=>startBookEdit());
$("#addMember").addEventListener("click",()=>startMemberEdit());
$("#addCategory").addEventListener("click",()=>startCategoryEdit());
// Ketika mencari buku
$("#bookSearch").addEventListener("input", () => {
  currentBookPage = 1;
  renderBooks();
});

// Ketika filter atau sorting berubah
["bookCategoryFilter", "bookAvailability", "bookSort"]
.forEach(s => {
  $("#" + s).addEventListener("change", () => {
    currentBookPage = 1;
    renderBooks();
  });
});

// Ketika tombol pagination diklik
$("#bookPagination").addEventListener("click", e => {
  const button = e.target.closest("[data-page]");

  if (!button || button.disabled) return;

  currentBookPage = Number(button.dataset.page);

  renderBooks();
});
$("#memberSearch").addEventListener("input",renderMembers);
$("#historySearch").addEventListener("input",renderHistory);
$("#historyStatus").addEventListener("change",renderHistory);
$("#closeModal").addEventListener("click",closeModal);$("#cancelModal").addEventListener("click",closeModal);
$("#modal").addEventListener("click",e=>{if(e.target===$("#modal"))closeModal();});

$("#modalForm").addEventListener("submit",e=>{
  e.preventDefault();if(!modalAction)return;
  const data=Object.fromEntries(new FormData(e.currentTarget).entries());
  try{modalAction(data);closeModal();}catch(err){toast(err.message||"Data tidak dapat disimpan.",true);}
});
document.addEventListener("click",e=>{
  const btn=e.target.closest("[data-action]");if(!btn)return;
  const itemId=btn.dataset.id,action=btn.dataset.action;
  if(action==="edit-book")startBookEdit(db.books.find(x=>x.id===itemId));
  if(action==="delete-book"){
    const book=db.books.find(x=>x.id===itemId);
    if(db.transactions.some(t=>t.bookId===itemId&&t.status==="borrowed"))return toast("Buku masih dipinjam, tidak dapat dihapus.",true);
    if(confirm(`Hapus buku "${book.title}"?`)){db.books=db.books.filter(x=>x.id!==itemId);save();toast("Buku dihapus.");}
  }
  if(action==="edit-category")startCategoryEdit(db.categories.find(x=>x.id===itemId));
  if(action==="delete-category"){
    if(db.books.some(b=>b.categoryId===itemId))return toast("Kategori masih digunakan oleh buku.",true);
    if(confirm("Hapus kategori ini?")){db.categories=db.categories.filter(x=>x.id!==itemId);save();toast("Kategori dihapus.");}
  }
  if(action==="edit-member")startMemberEdit(db.members.find(x=>x.id===itemId));
  if(action==="delete-member"){
    if(db.transactions.some(t=>t.memberId===itemId&&t.status==="borrowed"))return toast("Anggota masih memiliki pinjaman aktif.",true);
    if(confirm("Hapus anggota ini? Riwayat transaksi tetap disimpan.")){db.members=db.members.filter(x=>x.id!==itemId);save();toast("Anggota dihapus.");}
  }
  if(action==="return"){
    const t=db.transactions.find(x=>x.id===itemId);
    if(t&&t.status==="borrowed"&&confirm(`Proses pengembalian buku "${bookName(t.bookId)}"?`)){t.status="returned";t.returnDate=today();save();toast("Buku berhasil dikembalikan.");}
  }
});

$("#borrowDate").value=today();
const defaultDue=new Date();defaultDue.setDate(defaultDue.getDate()+7);$("#dueDate").value=defaultDue.toISOString().slice(0,10);
$("#borrowDate").max=today();
$("#borrowForm").addEventListener("submit",e=>{
  e.preventDefault();
  const memberId=$("#borrowMember").value,bookId=$("#borrowBook").value,borrowDate=$("#borrowDate").value,dueDate=$("#dueDate").value;
  const book=db.books.find(b=>b.id===bookId);
  if(!db.members.some(m=>m.id===memberId))return toast("Pilih anggota yang terdaftar.",true);
  if(!book||available(book)<1)return toast("Stok buku tidak tersedia.",true);
  if(!borrowDate||!dueDate||dueDate<borrowDate)return toast("Tanggal pengembalian harus sama atau setelah tanggal pinjam.",true);
  db.transactions.push({id:id("trx"),memberId,bookId,borrowDate,dueDate,returnDate:null,status:"borrowed",createdAt:Date.now()});
  save();e.target.reset();$("#borrowDate").value=today();$("#dueDate").value=defaultDue.toISOString().slice(0,10);toast("Peminjaman berhasil dicatat.");
});

function downloadBookReport() {
  if (!db.books.length) {
    return toast("Tidak ada data buku untuk diunduh.", true);
  }

  const headers = [
    "No",
    "Judul Buku",
    "Penulis",
    "Penerbit",
    "Tahun Terbit",
    "ISBN / Kode",
    "Kategori",
    "Total Stok",
    "Sedang Dipinjam",
    "Stok Tersedia"
  ];

  const rows = db.books.map((b, i) => [
    i + 1,
    `"${String(b.title).replace(/"/g, '""')}"`,
    `"${String(b.author).replace(/"/g, '""')}"`,
    `"${String(b.publisher).replace(/"/g, '""')}"`,
    b.year,
    `"${String(b.isbn).replace(/"/g, '""')}"`,
    `"${String(catName(b.categoryId)).replace(/"/g, '""')}"`,
    b.stock,
    borrowed(b.id),
    available(b)
  ]);

  const csvContent = [
    headers.join(","),
    ...rows.map(r => r.join(","))
  ].join("\n");

  const blob = new Blob(["\uFEFF" + csvContent], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  
  a.href = url;
  a.download = `Laporan-Buku-Libra-${today()}.csv`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);

  toast("Laporan buku berhasil diunduh.");
}

$("#downloadReport").addEventListener("click", downloadBookReport);

renderAll();
