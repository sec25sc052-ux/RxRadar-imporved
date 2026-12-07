"use strict";

/* =====================================
   RxRadar - Medicine Inventory System
   ===================================== */

const STORAGE_KEY = "rxradar_inventory_v2";

const $ = (id) => document.getElementById(id);

let medicines = [];
let chatHistory = [];

/* ---------- SAMPLE DATA ---------- */

function getSampleMedicines() {
  return [
    {
      id: "M001",
      name: "Paracetamol",
      facility: "Facility A",
      stock: 100,
      minimum: 30,
      expiry: "2027-06-30",
      batch: "PAR101"
    },
    {
      id: "M002",
      name: "Paracetamol",
      facility: "Facility B",
      stock: 8,
      minimum: 30,
      expiry: "2027-05-20",
      batch: "PAR102"
    },
    {
      id: "M003",
      name: "Amoxicillin",
      facility: "Facility A",
      stock: 80,
      minimum: 20,
      expiry: "2027-04-15",
      batch: "AMX201"
    },
    {
      id: "M004",
      name: "Amoxicillin",
      facility: "Facility C",
      stock: 5,
      minimum: 20,
      expiry: "2026-12-20",
      batch: "AMX202"
    },
    {
      id: "M005",
      name: "Cetirizine",
      facility: "Facility B",
      stock: 60,
      minimum: 15,
      expiry: "2027-09-10",
      batch: "CET301"
    },
    {
      id: "M006",
      name: "Ibuprofen",
      facility: "Facility C",
      stock: 10,
      minimum: 20,
      expiry: "2026-11-20",
      batch: "IBU401"
    },
    {
      id: "M007",
      name: "Vitamin C",
      facility: "Facility A",
      stock: 150,
      minimum: 25,
      expiry: "2027-10-10",
      batch: "VIT501"
    },
    {
      id: "M008",
      name: "ORS",
      facility: "Facility B",
      stock: 45,
      minimum: 10,
      expiry: "2027-08-15",
      batch: "ORS601"
    }
  ];
}

/* ---------- STORAGE ---------- */

function loadMedicines() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);

    if (saved !== null) {
      const parsed = JSON.parse(saved);

      if (Array.isArray(parsed) && parsed.every(isValidRecord)) {
        medicines = parsed;
        return;
      }
    }
  } catch (error) {
    console.error("Unable to load inventory:", error);
  }

  medicines = getSampleMedicines();
  saveMedicines();
}

function isValidRecord(item) {
  return item &&
    typeof item.id === "string" &&
    typeof item.name === "string" &&
    typeof item.facility === "string" &&
    Number.isFinite(item.stock) &&
    Number.isFinite(item.minimum) &&
    typeof item.expiry === "string" &&
    typeof item.batch === "string";
}

function saveMedicines() {
  try {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify(medicines)
    );
  } catch (error) {
    console.error("Unable to save inventory:", error);
    alert("Inventory could not be saved in this browser.");
  }
}

/* ---------- DATE AND STOCK HELPERS ---------- */

function daysUntilExpiry(dateString) {
  const date = new Date(dateString + "T00:00:00");
  const today = new Date();

  if (Number.isNaN(date.getTime())) return Infinity;

  today.setHours(0, 0, 0, 0);

  return Math.ceil(
    (date.getTime() - today.getTime()) / 86400000
  );
}

function getStockStatus(item) {
  const days = daysUntilExpiry(item.expiry);

  if (days < 0) return "expired";
  if (days <= 30) return "near";
  if (item.stock < item.minimum) return "low";
  if (item.stock >= item.minimum * 3) return "surplus";

  return "normal";
}

function statusLabel(status) {
  const labels = {
    expired: "Expired",
    near: "Near Expiry",
    low: "Low Stock",
    normal: "Normal",
    surplus: "Surplus"
  };

  return labels[status] || "Unknown";
}

function escapeHTML(value) {
  return String(value).replace(/[&<>"']/g, (character) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  })[character]);
}

function createId() {
  if (window.crypto && typeof window.crypto.randomUUID === "function") {
    return window.crypto.randomUUID();
  }

  return "M" + Date.now() + Math.random().toString(16).slice(2);
}

/* ---------- DASHBOARD ---------- */

function updateDashboard() {
  $("totalMedicines").textContent = medicines.length;

  $("lowStockCount").textContent =
    medicines.filter(m => getStockStatus(m) === "low").length;

  $("nearExpiryCount").textContent =
    medicines.filter(m => getStockStatus(m) === "near").length;

  $("surplusCount").textContent =
    medicines.filter(m => getStockStatus(m) === "surplus").length;

  renderAlerts();
  renderInventory();
  renderFacilityAnalytics();
}

/* ---------- ALERTS ---------- */

function renderAlerts() {
  const alerts = medicines.filter(item =>
    ["low", "near", "expired"].includes(getStockStatus(item))
  );

  $("alertCount").textContent = alerts.length + " alerts";

  if (alerts.length === 0) {
    $("alertList").innerHTML =
      '<p class="empty-message">No inventory alerts.</p>';
    return;
  }

  $("alertList").innerHTML = alerts.map(item => {
    const status = getStockStatus(item);

    const message = status === "expired"
      ? "has expired"
      : status === "near"
        ? "is approaching its expiry date"
        : "has low stock";

    return `
      <div class="alert-item ${status === "expired" ? "danger" : ""}">
        <strong>${escapeHTML(item.name)}</strong>
        at ${escapeHTML(item.facility)}
        ${message}. Current stock: ${item.stock}.
      </div>
    `;
  }).join("");
}

/* ---------- INVENTORY TABLE ---------- */

function renderInventory() {
  const query = $("searchInput").value.trim().toLowerCase();
  const filter = $("statusFilter").value;

  const filtered = medicines.filter(item => {
    const matchesSearch =
      item.name.toLowerCase().includes(query) ||
      item.facility.toLowerCase().includes(query) ||
      item.batch.toLowerCase().includes(query);

    const status = getStockStatus(item);

    const matchesFilter =
      filter === "all" || status === filter;

    return matchesSearch && matchesFilter;
  });

  $("tableSummary").textContent =
    `Showing ${filtered.length} of ${medicines.length} records`;

  if (filtered.length === 0) {
    $("medicineTable").innerHTML = `
      <tr>
        <td colspan="8">No matching medicines found.</td>
      </tr>
    `;
    return;
  }

  $("medicineTable").innerHTML = filtered.map(item => {
    const status = getStockStatus(item);

    return `
      <tr>
        <td>${escapeHTML(item.name)}</td>
        <td>${escapeHTML(item.facility)}</td>
        <td>${item.stock}</td>
        <td>${item.minimum}</td>
        <td>${escapeHTML(item.expiry)}</td>
        <td>${escapeHTML(item.batch)}</td>
        <td>
          <span class="status status-${status}">
            ${statusLabel(status)}
          </span>
        </td>
        <td>
          <div class="action-buttons">
            <button class="edit-btn"
              data-action="edit"
              data-id="${escapeHTML(item.id)}">
              Edit
            </button>
            <button class="delete-btn"
              data-action="delete"
              data-id="${escapeHTML(item.id)}">
              Delete
            </button>
          </div>
        </td>
      </tr>
    `;
  }).join("");
}

/* ---------- ADD AND EDIT MEDICINE ---------- */

function validateMedicine(data) {
  if (!data.name.trim()) {
    return "Medicine name is required.";
  }

  if (!data.facility) {
    return "Please select a facility.";
  }

  if (!Number.isInteger(data.stock) || data.stock < 0) {
    return "Stock must be a non-negative whole number.";
  }

  if (!Number.isInteger(data.minimum) || data.minimum < 1) {
    return "Minimum stock must be at least 1.";
  }

  if (!Number.isFinite(daysUntilExpiry(data.expiry))) {
    return "Please enter a valid expiry date.";
  }

  if (!data.expiry) {
    return "Expiry date is required.";
  }

  if (data.batch.length > 40) {
    return "Batch number is too long.";
  }

  return "";
}

function resetMedicineForm() {
  $("medicineForm").reset();
  $("editMedicineId").value = "";
  $("minimumStock").value = 10;
  $("saveMedicineBtn").textContent = "Add Medicine";
  $("cancelEditBtn").hidden = true;
}

function handleMedicineSubmit(event) {
  event.preventDefault();

  const id = $("editMedicineId").value;

  const data = {
    name: $("medicineName").value.trim(),
    facility: $("facilityName").value,
    stock: Number($("stockQuantity").value),
    minimum: Number($("minimumStock").value),
    expiry: $("expiryDate").value,
    batch: $("batchNumber").value.trim()
  };

  const error = validateMedicine(data);

  if (error) {
    alert(error);
    return;
  }

  if (id) {
    const index = medicines.findIndex(item => item.id === id);

    if (index === -1) {
      alert("Medicine record not found.");
      resetMedicineForm();
      return;
    }

    medicines[index] = {
      ...medicines[index],
      ...data
    };

    alert("Medicine updated successfully!");
  } else {
    medicines.push({
      id: createId(),
      ...data
    });

    alert("Medicine added successfully!");
  }

  saveMedicines();
  resetMedicineForm();
  updateDashboard();
}

function handleTableAction(event) {
  const button = event.target.closest("button[data-action]");

  if (!button) return;

  const item = medicines.find(
    medicine => medicine.id === button.dataset.id
  );

  if (!item) return;

  if (button.dataset.action === "edit") {
    $("editMedicineId").value = item.id;
    $("medicineName").value = item.name;
    $("facilityName").value = item.facility;
    $("stockQuantity").value = item.stock;
    $("minimumStock").value = item.minimum;
    $("expiryDate").value = item.expiry;
    $("batchNumber").value = item.batch;

    $("saveMedicineBtn").textContent = "Update Medicine";
    $("cancelEditBtn").hidden = false;

    $("medicineName").focus();
    $("medicineForm").scrollIntoView({ behavior: "smooth" });
  }

  if (button.dataset.action === "delete") {
    const confirmed = confirm(
      `Delete ${item.name} from ${item.facility}?`
    );

    if (!confirmed) return;

    medicines = medicines.filter(
      medicine => medicine.id !== item.id
    );

    saveMedicines();
    updateDashboard();
  }
}

/* ---------- STOCK TRANSFER SUGGESTIONS ---------- */

function generateRecommendations() {
  const suggestions = [];

  const shortages = medicines.filter(item =>
    getStockStatus(item) === "low"
  );

  shortages.forEach(receiver => {
    const donors = medicines.filter(item =>
      item.name.toLowerCase() === receiver.name.toLowerCase() &&
      item.facility !== receiver.facility &&
      getStockStatus(item) === "surplus"
    );

    donors.forEach(donor => {
      const available = donor.stock - donor.minimum;
      const needed = receiver.minimum - receiver.stock;
      const quantity = Math.min(available, needed);

      if (quantity > 0) {
        suggestions.push({
          name: receiver.name,
          from: donor.facility,
          to: receiver.facility,
          quantity
        });
      }
    });
  });

  if (suggestions.length === 0) {
    $("recommendations").innerHTML =
      '<p class="empty-message">No suitable transfer suggestions found. Check stock levels and expiry dates.</p>';
    return;
  }

  $("recommendations").innerHTML = suggestions.map(item => `
    <div class="recommendation-card">
      <h3>${escapeHTML(item.name)}</h3>
      <p>Possible transfer: <strong>${item.quantity} units</strong></p>
      <p>From: ${escapeHTML(item.from)}</p>
      <p>To: ${escapeHTML(item.to)}</p>
      <p class="small-note">
        Suggestion only. Authorised staff must verify and approve any transfer.
      </p>
    </div>
  `).join("");
}

/* ---------- FACILITY ANALYTICS ---------- */

function renderFacilityAnalytics() {
  const facilities = ["Facility A", "Facility B", "Facility C"];

  $("facilityAnalytics").innerHTML = facilities.map(facility => {
    const records = medicines.filter(
      item => item.facility === facility
    );

    const totalStock = records.reduce(
      (sum, item) => sum + item.stock, 0
    );

    const low = records.filter(
      item => getStockStatus(item) === "low"
    ).length;

    const percent = medicines.length
      ? Math.min(100, (records.length / medicines.length) * 100)
      : 0;

    return `
      <div class="facility-card">
        <h3>${facility}</h3>
        <p>Medicine types: ${records.length}</p>
        <p>Total units: ${totalStock}</p>
        <p>Low stock records: ${low}</p>
        <div class="progress-track"
          role="progressbar"
          aria-label="${facility} share of medicine records"
          aria-valuenow="${Math.round(percent)}"
          aria-valuemin="0"
          aria-valuemax="100">
          <div class="progress-bar"
            style="width:${percent}%"></div>
        </div>
      </div>
    `;
  }).join("");
}

/* ---------- CSV EXPORT ---------- */

function csvSafe(value) {
  let textValue = String(value ?? "");

  if (/^[\s]*[=+\-@]/.test(textValue)) {
    textValue = "'" + textValue;
  }

  return '"' + textValue.replace(/"/g, '""') + '"';
}

function exportCSV() {
  const headers = [
    "Medicine",
    "Facility",
    "Stock",
    "Minimum Stock",
    "Expiry Date",
    "Batch Number",
    "Status"
  ];

  const rows = medicines.map(item => [
    item.name,
    item.facility,
    item.stock,
    item.minimum,
    item.expiry,
    item.batch,
    statusLabel(getStockStatus(item))
  ]);

  const csv = [headers, ...rows]
    .map(row => row.map(csvSafe).join(","))
    .join("\r\n");

  const blob = new Blob(
    ["\uFEFF" + csv],
    { type: "text/csv;charset=utf-8;" }
  );

  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");

  link.href = url;
  link.download = "rxradar_inventory.csv";
  link.click();

  URL.revokeObjectURL(url);
}

/* ---------- INVENTORY CHATBOT ---------- */

function addChatMessage(message, type) {
  const paragraph = document.createElement("p");

  paragraph.className =
    type === "user" ? "user-message" : "bot-message";

  paragraph.textContent = message;

  $("chatBox").appendChild(paragraph);
  $("chatBox").scrollTop = $("chatBox").scrollHeight;
}

function getChatResponse(question) {
  const q = question.toLowerCase();

  if (q.includes("low stock")) {
    const items = medicines.filter(
      item => getStockStatus(item) === "low"
    );

    return items.length
      ? "Low stock: " + items.map(
          item => `${item.name} (${item.facility})`
        ).join(", ")
      : "There are no low-stock records currently.";
  }

  if (q.includes("expired")) {
    const items = medicines.filter(
      item => getStockStatus(item) === "expired"
    );

    return items.length
      ? "Expired records: " + items.map(
          item => item.name + " at " + item.facility
        ).join(", ")
      : "No expired records found.";
  }

  if (q.includes("expiry") || q.includes("expiring")) {
    const items = medicines.filter(
      item => getStockStatus(item) === "near"
    );

    return items.length
      ? "Near-expiry records: " + items.map(
          item => item.name + " at " + item.facility
        ).join(", ")
      : "No near-expiry records found.";
  }

  if (q.includes("surplus")) {
    const items = medicines.filter(
      item => getStockStatus(item) === "surplus"
    );

    return items.length
      ? "Surplus medicines: " + items.map(
          item => item.name + " at " + item.facility
        ).join(", ")
      : "No surplus stock records found.";
  }

  if (q.includes("total") || q.includes("how many")) {
    return `There are ${medicines.length} medicine records in the inventory.`;
  }

  if (q.includes("help")) {
    return "Try asking: Which medicines have low stock? Which are near expiry? Show surplus stock. How many medicines are available?";
  }

  return "I can help with low stock, expired medicines, near expiry, surplus stock and inventory totals. Type 'help' to see examples.";
}

function handleChatSubmit(event) {
  event.preventDefault();

  const input = $("chatInput");
  const question = input.value.trim();

  if (!question) return;

  addChatMessage(question, "user");

  const answer = getChatResponse(question);
  addChatMessage(answer, "bot");

  chatHistory.push({ question, answer });
  input.value = "";
}

/* ---------- SYSTEM SELF-TEST ---------- */

function runSystemTests() {
  const tests = [
    {
      name: "Low stock detection",
      run: () => getStockStatus({
        stock: 2,
        minimum: 10,
        expiry: "2099-01-01"
      }) === "low"
    },
    {
      name: "Surplus stock detection",
      run: () => getStockStatus({
        stock: 50,
        minimum: 10,
        expiry: "2099-01-01"
      }) === "surplus"
    },
    {
      name: "Expired medicine detection",
      run: () => getStockStatus({
        stock: 50,
        minimum: 10,
        expiry: "2000-01-01"
      }) === "expired"
    },
    {
      name: "Near expiry detection",
      run: () => {
        const date = new Date();
        date.setDate(date.getDate() + 10);

        const expiry =
          date.getFullYear() + "-" +
          String(date.getMonth() + 1).padStart(2, "0") + "-" +
          String(date.getDate()).padStart(2, "0");

        return getStockStatus({
          stock: 50,
          minimum: 10,
          expiry
        }) === "near";
      }
    },
    {
      name: "Invalid stock rejection",
      run: () => Boolean(validateMedicine({
        name: "Test",
        facility: "Facility A",
        stock: -1,
        minimum: 10,
        expiry: "2099-01-01",
        batch: "TEST"
      }))
    },
    {
      name: "Blank medicine rejection",
      run: () => Boolean(validateMedicine({
        name: "",
        facility: "Facility A",
        stock: 10,
        minimum: 5,
        expiry: "2099-01-01",
        batch: "TEST"
      }))
    }
  ];

  let passed = 0;

  $("testResults").innerHTML = tests.map(test => {
    let success = false;

    try {
      success = test.run();
    } catch (error) {
      console.error(error);
    }

    if (success) passed++;

    return `
      <div class="test-result ${success ? "" : "failed"}">
        ${success ? "PASS" : "FAIL"} — ${escapeHTML(test.name)}
      </div>
    `;
  }).join("");

  const summary = document.createElement("p");
  summary.textContent = `${passed} of ${tests.length} tests passed.`;
  $("testResults").prepend(summary);
}

/* ---------- LOGIN AND LOGOUT ---------- */

function showDashboard() {
  $("loginPage").hidden = true;
  $("dashboardPage").hidden = false;
  updateDashboard();
}

function showLogin() {
  $("dashboardPage").hidden = true;
  $("loginPage").hidden = false;
}

function handleLogin(event) {
  event.preventDefault();

  const email = $("loginEmail").value.trim();
  const password = $("loginPassword").value;

  if (!email || password.length < 6) {
    alert("Enter a valid email and a password of at least 6 characters.");
    return;
  }

  // Demo-only login. This is not secure authentication.
  showDashboard();
}

/* ---------- INITIALIZATION ---------- */

document.addEventListener("DOMContentLoaded", () => {
  loadMedicines();

  $("loginForm").addEventListener("submit", handleLogin);

  $("logoutBtn").addEventListener("click", showLogin);

  $("medicineForm").addEventListener(
    "submit",
    handleMedicineSubmit
  );

  $("cancelEditBtn").addEventListener(
    "click",
    resetMedicineForm
  );

  $("medicineTable").addEventListener(
    "click",
    handleTableAction
  );

  $("searchInput").addEventListener(
    "input",
    renderInventory
  );

  $("statusFilter").addEventListener(
    "change",
    renderInventory
  );

  $("recommendBtn").addEventListener(
    "click",
    generateRecommendations
  );

  $("exportBtn").addEventListener(
    "click",
    exportCSV
  );

  $("chatForm").addEventListener(
    "submit",
    handleChatSubmit
  );

  $("runTestsBtn").addEventListener(
    "click",
    runSystemTests
  );

  resetMedicineForm();
  showLogin();

  console.log("RxRadar initialized successfully.");
});