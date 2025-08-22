// Load data
let transactions = JSON.parse(localStorage.getItem("transactions")) || [];
let categories = JSON.parse(localStorage.getItem("categories")) || ["Food", "Bills", "Transport", "Others"];

// -------- INDEX PAGE --------
const form = document.getElementById("transactionForm");
if (form) {
  const categorySelect = document.getElementById("categorySelect");
  categorySelect.innerHTML = categories.map(c => `<option value="${c}">${c}</option>`).join("");

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const title = document.getElementById("title").value;
    const amount = parseFloat(document.getElementById("amount").value);
    const type = document.getElementById("type").value;
    const category = categorySelect.value;

    transactions.push({ title, amount, type, category, date: new Date().toLocaleDateString() });
    localStorage.setItem("transactions", JSON.stringify(transactions));

    alert("Transaction Added!");
    form.reset();
  });
}

// -------- CATEGORY PAGE --------
const categoryForm = document.getElementById("categoryForm");
if (categoryForm) {
  categoryForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const newCategory = document.getElementById("categoryInput").value;
    categories.push(newCategory);
    localStorage.setItem("categories", JSON.stringify(categories));
    document.getElementById("categoryInput").value = "";
    renderCategories();
  });
}

function renderCategories() {
  const categoryList = document.getElementById("categoryList");
  if (categoryList) {
    categoryList.innerHTML = "";
    categories.forEach((cat, index) => {
      const li = document.createElement("li");
      li.innerHTML = `
        <span style="cursor:pointer;color:#ff7e5f;" onclick="filterCategory('${cat}')">${cat}</span>
        <button class="delete-btn" onclick="deleteCategory(${index})">Delete</button>
      `;
      categoryList.appendChild(li);
    });
  }
}
function deleteCategory(index) {
  categories.splice(index, 1);
  localStorage.setItem("categories", JSON.stringify(categories));
  renderCategories();
}
renderCategories();

// Redirect to summary with category filter
function filterCategory(cat) {
  localStorage.setItem("filterCategory", cat);
  window.location.href = "summary.html";
}

// -------- SUMMARY PAGE --------
function renderSummary() {
  const summaryDiv = document.getElementById("summary");
  if (!summaryDiv) return;

  let filteredCategory = localStorage.getItem("filterCategory");
  let dataToShow = filteredCategory ? transactions.filter(t => t.category === filteredCategory) : transactions;

  if (dataToShow.length === 0) {
    summaryDiv.innerHTML = "<p>No transactions yet.</p>";
    return;
  }

  let income = dataToShow.filter(t => t.type === "income").reduce((acc, t) => acc + t.amount, 0);
  let expense = dataToShow.filter(t => t.type === "expense").reduce((acc, t) => acc + t.amount, 0);
  let saving = dataToShow.filter(t => t.type === "saving").reduce((acc, t) => acc + t.amount, 0);
  let balance = income - expense;

  summaryDiv.innerHTML = `
    <h2>Total Income: ₹${income}</h2>
    <h2>Total Expenses: ₹${expense}</h2>
    <h2>Total Savings: ₹${saving}</h2>
    <h2>Balance: ₹${balance}</h2>
    ${filteredCategory ? `<p>🔎 Filtered by: <b>${filteredCategory}</b></p>` : ""}
  `;

  // Transaction list
  const transactionList = document.getElementById("transactionList");
  if (transactionList) {
    transactionList.innerHTML = "";
    dataToShow.forEach((t, index) => {
      const li = document.createElement("li");
      li.innerHTML = `
        ${t.date} - ${t.title} [${t.category}] : ₹${t.amount} (${t.type})
        <button class="delete-btn" onclick="deleteTransaction(${transactions.indexOf(t)})">Delete</button>
      `;
      transactionList.appendChild(li);
    });
  }

  // Chart
  const ctx = document.getElementById("chart");
  if (ctx) {
    new Chart(ctx, {
      type: "pie",
      data: {
        labels: ["Income", "Expense", "Savings"],
        datasets: [{
          data: [income, expense, saving],
          backgroundColor: ["#4CAF50", "#FF5252", "#FFC107"]
        }]
      }
    });
  }
}
renderSummary();

function deleteTransaction(index) {
  transactions.splice(index, 1);
  localStorage.setItem("transactions", JSON.stringify(transactions));
  renderSummary();
}

// ... existing code ...

// -------- DOWNLOAD AS PDF --------
const pdfBtn = document.getElementById("downloadPDF");
if (pdfBtn) {
  pdfBtn.addEventListener("click", () => {
    const { jsPDF } = window.jspdf;
    const doc = new jsPDF();

    doc.setFontSize(18);
    doc.text("FinTrack - Financial Summary", 20, 20);

    let y = 40;
    let filteredCategory = localStorage.getItem("filterCategory");
    let dataToShow = filteredCategory ? transactions.filter(t => t.category === filteredCategory) : transactions;

    if (dataToShow.length === 0) {
      doc.text("No transactions available.", 20, y);
    } else {
      let income = dataToShow.filter(t => t.type === "income").reduce((a, t) => a + t.amount, 0);
      let expense = dataToShow.filter(t => t.type === "expense").reduce((a, t) => a + t.amount, 0);
      let saving = dataToShow.filter(t => t.type === "saving").reduce((a, t) => a + t.amount, 0);
      let balance = income - expense;

      doc.setFontSize(14);
      doc.text(`Total Income: ₹${income}`, 20, y);
      doc.text(`Total Expense: ₹${expense}`, 20, y + 10);
      doc.text(`Total Savings: ₹${saving}`, 20, y + 20);
      doc.text(`Balance: ₹${balance}`, 20, y + 30);

      y += 50;
      doc.setFontSize(16);
      doc.text("Transactions:", 20, y);
      y += 10;

      dataToShow.forEach((t, i) => {
        doc.setFontSize(12);
        doc.text(`${t.date} - ${t.title} [${t.category}] : ₹${t.amount} (${t.type})`, 20, y);
        y += 7;
        if (y > 270) { // create new page if too long
          doc.addPage();
          y = 20;
        }
      });
    }

    doc.save("Financial_Summary.pdf");
  });
}

// -------- DOWNLOAD AS EXCEL --------
const excelBtn = document.getElementById("downloadExcel");
if (excelBtn) {
  excelBtn.addEventListener("click", () => {
    let filteredCategory = localStorage.getItem("filterCategory");
    let dataToShow = filteredCategory ? transactions.filter(t => t.category === filteredCategory) : transactions;

    if (dataToShow.length === 0) {
      alert("No transactions available to export.");
      return;
    }

    // Convert to worksheet
    let worksheet = XLSX.utils.json_to_sheet(dataToShow);
    let workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Summary");

    // Export to Excel
    XLSX.writeFile(workbook, "Financial_Summary.xlsx");
  });
}
