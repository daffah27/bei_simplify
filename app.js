
// --- KONFIGURASI STATE ---
let allCompanies = [];
let filteredCompanies = [];
let yearlyData = {}; // Cache untuk menyimpan data tahunan (2020-2024)
let currentPage = 1;
let pageSize = 10;
let myChart = null; // Instance Chart.js
let currentModalData = [];

// --- ELEMENT SELECTORS ---
const pageList = document.getElementById('pageList');
const pageDetail = document.getElementById('pageDetail');
const pageStats = document.getElementById('pageStats'); // Pastikan ID ini ada di HTML

const tableBody = document.getElementById('tableBody');
const searchInput = document.getElementById('searchInput');
const pageSizeSelect = document.getElementById('pageSize');
const prevBtn = document.getElementById('prevBtn');
const nextBtn = document.getElementById('nextBtn');
const paginationInfo = document.getElementById('paginationInfo');
const yearCardsContainer = document.getElementById('yearCardsContainer');

// --- 1. INISIALISASI APLIKASI ---
async function init() {
    try {
        const response = await fetch('perusahaan-ka-afra.json');
        const json = await response.json();

        // Sesuai struktur data: { data: [...] }
        allCompanies = json.data || [];
        filteredCompanies = [...allCompanies];

        renderTable();
    } catch (error) {
        console.error("Gagal memuat daftar perusahaan:", error);
        tableBody.innerHTML = `<tr><td colspan="3" class="p-8 text-center text-red-500 font-bold">Gagal memuat data daftarperusahaan.json</td></tr>`;
    }
}

// --- 2. LOGIKA TABEL UTAMA ---
function renderTable() {
    const startIndex = (currentPage - 1) * pageSize;
    const endIndex = startIndex + pageSize;
    const paginatedItems = filteredCompanies.slice(startIndex, endIndex);

    tableBody.innerHTML = '';

    if (paginatedItems.length === 0) {
        tableBody.innerHTML = `<tr><td colspan="3" class="p-8 text-center text-slate-400 font-medium">Data perusahaan tidak ditemukan</td></tr>`;
    }

    paginatedItems.forEach(company => {
        const row = document.createElement('tr');
        row.className = "hover:bg-slate-50 transition-colors group border-b border-slate-100";
        row.innerHTML = `
            <td class="px-6 py-4 font-bold text-blue-600">${company.Code}</td>
            <td class="px-6 py-4 font-medium text-slate-700">
                ${company.Name}
                <br><span class="text-[10px] text-slate-400 font-normal uppercase tracking-wider">Papan: ${company.ListingBoard}</span>
            </td>
            <td class="px-6 py-4 text-center">
                <button onclick="showDetail('${company.Code}', '${company.Name.replace(/'/g, "\\'")}')" 
                        class="bg-slate-900 text-white px-4 py-2 rounded-xl text-xs font-black hover:bg-blue-600 transition-all shadow-sm active:scale-95">
                    LIHAT LAPORAN
                </button>
            </td>
        `;
        tableBody.appendChild(row);
    });

    updatePaginationControls();
}

// --- 3. LOGIKA HALAMAN DETAIL ---
async function showDetail(code, name) {
    // UI Switch
    document.getElementById('detailTitle').innerText = code;
    document.getElementById('detailSubtitle').innerText = name;
    yearCardsContainer.innerHTML = '';

    pageList.classList.add('hidden');
    if (pageStats) pageStats.classList.add('hidden');
    pageDetail.classList.remove('hidden');
    window.scrollTo(0, 0);

    const years = ['2020', '2021', '2022', '2023', '2024'];

    for (const year of years) {
        // Render placeholder loading per kartu
        const cardPlaceholder = document.createElement('div');
        cardPlaceholder.id = `card-${year}`;
        cardPlaceholder.className = "bg-white p-6 rounded-2xl border border-slate-200 animate-pulse";
        cardPlaceholder.innerHTML = `<div class="h-6 bg-slate-200 rounded w-1/4 mb-4"></div><div class="h-20 bg-slate-50 rounded"></div>`;
        yearCardsContainer.appendChild(cardPlaceholder);

        // Load data tahunan jika belum di-cache
        if (!yearlyData[year]) {
            try {
                const res = await fetch(`data${year}.json`);
                const json = await res.json();
                yearlyData[year] = json.Results || [];
            } catch (e) {
                console.warn(`File data${year}.json tidak ditemukan`);
                yearlyData[year] = [];
            }
        }

        // Cari data spesifik emiten
        const report = yearlyData[year].find(r => r.KodeEmiten === code);
        renderYearCard(year, report);
    }
}

function renderYearCard(year, report) {
    const card = document.getElementById(`card-${year}`);
    if (!card) return;

    card.className = "bg-white p-6 rounded-2xl border border-slate-200 shadow-sm hover:shadow-md transition-all animate-none";

    let attachmentList = '<p class="text-slate-400 text-sm italic">Laporan tidak tersedia.</p>';

    if (report && report.Attachments && report.Attachments.length > 0) {
        attachmentList = report.Attachments.map(file => `
            <a href="https://www.idx.co.id${file.File_Path}" target="_blank" 
               class="flex items-center gap-3 p-3 mb-2 rounded-xl bg-slate-50 hover:bg-blue-50 text-slate-700 hover:text-blue-700 transition-all border border-transparent hover:border-blue-100 group/file">
                <div class="w-10 h-10 flex flex-col items-center justify-center rounded-lg bg-white shadow-sm font-black text-[9px] uppercase border border-slate-100">
                    <span class="text-blue-500">${file.File_Type.replace('.', '')}</span>
                </div>
                <div class="flex-1 overflow-hidden">
                    <p class="text-[11px] font-bold truncate leading-tight group-hover/file:underline">${file.File_Name}</p>
                    <p class="text-[10px] text-slate-400 font-medium">${file.File_Size > 0 ? (file.File_Size / 1024 / 1024).toFixed(2) + ' MB' : 'Size N/A'}</p>
                </div>
            </a>
        `).join('');
    }

    card.innerHTML = `
        <div class="flex items-center justify-between mb-4">
            <h3 class="text-2xl font-black text-slate-800">${year}</h3>
            <span class="px-3 py-1 rounded-full text-[10px] font-bold ${report ? 'bg-green-100 text-green-700' : 'bg-slate-100 text-slate-400'}">
                ${report ? 'TERSEDIA' : 'N/A'}
            </span>
        </div>
        <div class="space-y-1">
            ${attachmentList}
        </div>
    `;
}

// --- 4. LOGIKA GRAFIK STATISTIK ---
async function showStatsPage() {
    // 1. Tampilkan halaman stats & sembunyikan yang lain
    pageList.classList.add('hidden');
    pageDetail.classList.add('hidden');
    const statsElem = document.getElementById('pageStats');
    if (statsElem) statsElem.classList.remove('hidden');
    window.scrollTo(0, 0);

    // 2. Siapkan list kode perusahaan yang valid dari daftarperusahaan.json
    // Kita buat Set agar pencarian (lookup) lebih cepat
    const validCompanyCodes = new Set(allCompanies.map(c => c.Code));

    const years = ['2020', '2021', '2022', '2023', '2024'];
    const filteredCounts = [];

    // 3. Proses perhitungan dengan validasi
    for (const year of years) {
        if (!yearlyData[year]) {
            try {
                const res = await fetch(`data${year}.json`);
                const json = await res.json();
                yearlyData[year] = json.Results || [];
            } catch (e) {
                console.warn(`File data${year}.json tidak ditemukan`);
                yearlyData[year] = [];
            }
        }

        /**
         * LOGIKA PENCOCOKAN:
         * Kita filter data tahunan, hanya hitung jika KodeEmiten-nya 
         * ada di dalam daftarperusahaan.json
         */
        const verifiedDataThisYear = yearlyData[year].filter(report =>
            validCompanyCodes.has(report.KodeEmiten)
        );

        filteredCounts.push(verifiedDataThisYear.length);
    }

    // 4. Kirim hasil perhitungan yang sudah valid ke grafik
    renderChart(years, filteredCounts);
}

function renderChart(labels, data) {
    const ctx = document.getElementById('companyChart');
    if (!ctx) return;

    if (myChart) myChart.destroy();

    const validCompanyCodes = new Set(allCompanies.map(c => c.Code));

    myChart = new Chart(ctx.getContext('2d'), {
        type: 'bar',
        data: {
            labels: labels,
            datasets: [{
                label: 'Jumlah Perusahaan',
                data: data,
                backgroundColor: '#3b82f6',
                hoverBackgroundColor: '#1d4ed8',
                borderRadius: 12,
                barThickness: 50
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            onClick: (event, elements) => {
                if (elements.length > 0) {
                    const index = elements[0].index;
                    const year = labels[index];

                    // Ambil data asli dari daftar perusahaan yang cocok
                    const filtered = yearlyData[year]
                        .filter(r => validCompanyCodes.has(r.KodeEmiten))
                        .map(r => ({
                            Code: r.KodeEmiten,
                            Name: r.NamaEmiten
                        }));

                    openModal(year, filtered);
                }
            },
            plugins: {
                legend: { display: false },
                tooltip: {
                    callbacks: {
                        footer: () => 'Klik untuk detail'
                    }
                }
            },
            scales: {
                y: { beginAtZero: true },
                x: { grid: { display: false } }
            }
        }
    });
}

// --- FUNGSI MODAL ---
function openModal(year, companies) {
    const modal = document.getElementById('companyModal');
    const modalTitle = document.getElementById('modalTitle');
    const modalCount = document.getElementById('modalCount');

    currentModalData = companies; // Simpan ke state global modal
    modalTitle.innerText = `Perusahaan Tahun ${year}`;
    modalCount.innerText = `${companies.length} Perusahaan terverifikasi`;

    renderModalList(companies);
    modal.classList.remove('hidden');
    document.body.style.overflow = 'hidden'; // Lock scroll body
}

function closeModal() {
    document.getElementById('companyModal').classList.add('hidden');
    document.body.style.overflow = 'auto';
    document.getElementById('modalSearchInput').value = '';
}
document.getElementById('modalSearchInput').addEventListener('input', (e) => {
    const term = e.target.value.toUpperCase();
    const filtered = currentModalData.filter(c => 
        c.Code.toUpperCase().includes(term) || 
        c.Name.toUpperCase().includes(term)
    );
    renderModalList(filtered);
});

function renderModalList(data) {
    const container = document.getElementById('modalListContainer');
    container.innerHTML = '';

    if (data.length === 0) {
        container.innerHTML = '<p class="text-center py-8 text-slate-400">Tidak ada data ditemukan.</p>';
        return;
    }

    data.forEach(item => {
        const div = document.createElement('div');
        div.className = "flex items-center justify-between p-4 hover:bg-blue-50 rounded-2xl transition-all group border border-transparent hover:border-blue-100";
        div.innerHTML = `
            <div>
                <p class="font-black text-blue-600">${item.Code}</p>
                <p class="text-sm font-bold text-slate-700">${item.Name}</p>
            </div>
        `;
        container.appendChild(div);
    });
}

// --- 5. HELPER & EVENT LISTENERS ---
function showListPage() {
    pageDetail.classList.add('hidden');
    const statsElem = document.getElementById('pageStats');
    if (statsElem) statsElem.classList.add('hidden');
    pageList.classList.remove('hidden');
}

function updatePaginationControls() {
    const totalPages = Math.ceil(filteredCompanies.length / pageSize);
    paginationInfo.innerText = `HALAMAN ${currentPage} DARI ${totalPages || 1} (${filteredCompanies.length} TOTAL)`;
    prevBtn.disabled = currentPage === 1;
    nextBtn.disabled = currentPage >= totalPages || totalPages === 0;
}

searchInput.addEventListener('input', (e) => {
    const term = e.target.value.toUpperCase();
    filteredCompanies = allCompanies.filter(c =>
        c.Code.toUpperCase().includes(term) ||
        c.Name.toUpperCase().includes(term)
    );
    currentPage = 1;
    renderTable();
});

pageSizeSelect.addEventListener('change', (e) => {
    pageSize = parseInt(e.target.value);
    currentPage = 1;
    renderTable();
});

prevBtn.addEventListener('click', () => {
    if (currentPage > 1) {
        currentPage--;
        renderTable();
        window.scrollTo(0, 0);
    }
});

nextBtn.addEventListener('click', () => {
    const totalPages = Math.ceil(filteredCompanies.length / pageSize);
    if (currentPage < totalPages) {
        currentPage++;
        renderTable();
        window.scrollTo(0, 0);
    }
});

// Jalankan aplikasi
init();