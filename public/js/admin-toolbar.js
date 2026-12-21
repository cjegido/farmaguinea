(function () {
  'use strict';

  const search = document.getElementById('fgSearch');
  const status = document.getElementById('fgEstadoFilter');
  const records = Array.from(document.querySelectorAll('[data-search][data-estado]'));
  const exportButton = document.getElementById('fgExportCsv');

  function normalize(value) {
    return String(value || '').trim().toLocaleLowerCase('es').normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  }

  function applyFilters() {
    const term = normalize(search && search.value);
    const selectedStatus = status && status.value;
    records.forEach((record) => {
      const matchesText = !term || normalize(record.dataset.search || record.textContent).includes(term);
      const matchesStatus = !selectedStatus || record.dataset.estado === selectedStatus;
      record.hidden = !(matchesText && matchesStatus);
    });
  }

  if (search) search.addEventListener('input', applyFilters);
  if (status) status.addEventListener('change', applyFilters);

  function csvCell(value) {
    let text = String(value == null ? '' : value);
    // Neutraliza fórmulas al abrir el CSV en Excel o LibreOffice.
    if (/^[\u0000-\u0020]*[=+\-@]/.test(text)) text = `'${text}`;
    return `"${text.replace(/"/g, '""')}"`;
  }

  if (exportButton) {
    exportButton.addEventListener('click', () => {
      const rows = Array.from(document.querySelectorAll('#fgPharmaciesTable tbody tr[data-csv-name]'))
        .filter((row) => !row.hidden);
      const lines = [
        ['Farmacia', 'Ciudad', 'Estado de cuenta', 'Permiso sanitario'].map(csvCell).join(','),
        ...rows.map((row) => [
          row.dataset.csvName,
          row.dataset.csvCity,
          row.dataset.csvEstado,
          row.dataset.csvLicense,
        ].map(csvCell).join(',')),
      ];
      const blob = new Blob([`\uFEFF${lines.join('\r\n')}`], { type: 'text/csv;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `farmaguinea-farmacias-${new Date().toISOString().slice(0, 10)}.csv`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    });
  }
})();
