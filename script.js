const $ = id => document.getElementById(id);

const UNITS = ['Sft.', 'Rft.', 'Sqm', 'Nos.', 'Kg', 'Lump sum'];

// 12345.5 becomes "12,345.50" (Indian comma style)
function money(n) {
  return n.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

// add one row to the table
function addRow(d = {}) {
  const tr = document.createElement('tr');
  tr.innerHTML = `
    <td class="sr"></td>
    <td data-label="Particular"><input class="p"></td>
    <td data-label="Rate"><input class="r" type="number" inputmode="decimal" min="0" step="any"></td>
    <td data-label="Unit"><select class="u">${UNITS.map(u => `<option>${u}</option>`).join('')}</select></td>
    <td data-label="Qty"><input class="q" type="number" inputmode="decimal" min="0" step="any"></td>
    <td data-label="Amount"><input class="a" readonly value="0.00"></td>`;

  tr.querySelector('.p').value = d.particular || '';
  tr.querySelector('.r').value = d.rate ?? '';
  tr.querySelector('.q').value = d.qty ?? '';
  if (d.unit) tr.querySelector('.u').value = d.unit;

  $('rows').appendChild(tr);
  renumber();
  recalc();
}

// keep Sr.No as 1, 2, 3...
function renumber() {
  [...$('rows').rows].forEach((tr, i) => {
    tr.querySelector('.sr').textContent = i + 1;
  });
}

// amount = rate x qty for each row, then add them all up
function recalc() {
  let total = 0;
  [...$('rows').rows].forEach(tr => {
    const rate = parseFloat(tr.querySelector('.r').value) || 0;
    const qty = parseFloat(tr.querySelector('.q').value) || 0;
    const amount = rate * qty;
    tr.querySelector('.a').value = money(amount);
    total += amount;
  });
  $('total').value = money(total);
  $('words').value = amountInWords(total);   // new line
}

// recalculate whenever anything in the table changes
$('rows').addEventListener('input', recalc);

$('addRow').onclick = () => {
  addRow();
};

$('removeRow').onclick = () => {
  if ($('rows').rows.length > 1) {      // always keep at least one row
    $('rows').lastElementChild.remove();
    renumber();
    recalc();
  }
};

// run once when the page opens
const t = new Date();
$('date').value = `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}-${String(t.getDate()).padStart(2, '0')}`;
addRow();

const ONES = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten',
  'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen'];
const TENS = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];

// 0 to 99
function twoDigits(n) {
  if (n < 20) return ONES[n];
  return TENS[Math.floor(n / 10)] + (n % 10 ? ' ' + ONES[n % 10] : '');
}

// 0 to 999
function threeDigits(n) {
  const hundreds = Math.floor(n / 100);
  const rest = n % 100;
  let text = '';
  if (hundreds) text += ONES[hundreds] + ' Hundred';
  if (hundreds && rest) text += ' ';
  if (rest) text += twoDigits(rest);
  return text;
}

// full amount, Indian style: Crore, Lakh, Thousand
function amountInWords(amount) {
  const totalPaise = Math.round(amount * 100);
  if (totalPaise === 0) return 'Zero Rupees Only';

  const rupees = Math.floor(totalPaise / 100);
  const paise = totalPaise % 100;

  let n = rupees;
  const crore = Math.floor(n / 10000000); n %= 10000000;
  const lakh = Math.floor(n / 100000);    n %= 100000;
  const thousand = Math.floor(n / 1000);  n %= 1000;

  const parts = [];
  if (crore) parts.push(threeDigits(crore) + ' Crore');
  if (lakh) parts.push(twoDigits(lakh) + ' Lakh');
  if (thousand) parts.push(twoDigits(thousand) + ' Thousand');
  if (n) parts.push(threeDigits(n));

  let text = rupees ? parts.join(' ') + ' Rupees' : '';
  if (paise) text += (rupees ? ' and ' : '') + twoDigits(paise) + ' Paise';
  return text + ' Only';
}


let mode = 'quotation';

function setMode(m) {
  mode = m;
  // the .bill class on <body> is what shows the PAN and Bill No fields (see the CSS)
  document.body.classList.toggle('bill', m === 'bill');
  $('tabQuote').classList.toggle('active', m === 'quotation');
  $('tabBill').classList.toggle('active', m === 'bill');
  $('download').textContent = m === 'bill' ? 'Download Bill PDF' : 'Download Quotation PDF';

  // only replace the subject if it is empty or still the default word
  const s = $('subject').value;
  if (s === '' || s === 'Quotation' || s === 'Bill') {
    $('subject').value = m === 'bill' ? 'Bill' : 'Quotation';
  }
}

$('tabQuote').onclick = () => setMode('quotation');
$('tabBill').onclick = () => setMode('bill');
setMode('quotation');


function getData() {
  const rows = [...$('rows').rows].map(tr => {
    const rate = parseFloat(tr.querySelector('.r').value) || 0;
    const qty = parseFloat(tr.querySelector('.q').value) || 0;
    return {
      particular: tr.querySelector('.p').value,
      rate: rate,
      unit: tr.querySelector('.u').value,
      qty: qty,
      amount: rate * qty
    };
  });
  const total = rows.reduce((sum, r) => sum + r.amount, 0);

  return {
    mode: mode,
    phone1: $('phone1').value,
    phone2: $('phone2').value,
    address: $('address').value,
    to: $('to').value,
    pan: $('pan').value,
    billNo: $('billNo').value,
    date: $('date').value,
    subject: $('subject').value,
    rows: rows,
    total: total,
    words: amountInWords(total)
  };
}


const BUSINESS = { name: 'A.S. ARTS', tagline: 'Interior Design' };

// 2026-12-15 becomes 15-12-2026
function fmtDate(iso) {
  return iso ? iso.split('-').reverse().join('-') : '';
}

function buildPdf(d) {
  const doc = new window.jspdf.jsPDF();
  const w = doc.internal.pageSize.getWidth();

  // heading
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(20);
  doc.text(BUSINESS.name, w / 2, 18, { align: 'center' });
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.text(BUSINESS.tagline, w / 2, 25, { align: 'center' });
  doc.line(14, 29, w - 14, 29);

  // left side: phones and address
  const left = [];
  const phones = [d.phone1, d.phone2].filter(Boolean).join(', ');
  if (phones) left.push('Phone: ' + phones);
  if (d.address) left.push(...doc.splitTextToSize('Address: ' + d.address, 90));
  doc.text(left, 14, 37);

  // right side: bill no, date, client, PAN
  const right = [];
  if (d.mode === 'bill' && d.billNo) right.push('Bill No: ' + d.billNo);
  right.push('Date: ' + fmtDate(d.date));
  if (d.to) right.push('To: ' + d.to);
  if (d.mode === 'bill' && d.pan) right.push('PAN: ' + d.pan);
  doc.text(right, w - 14, 37, { align: 'right' });

  let y = 37 + Math.max(left.length, right.length) * 5 + 6;

  // subject line
  if (d.subject) {
    doc.setFont('helvetica', 'bold');
    doc.text('Subject: ' + d.subject, 14, y);
    doc.setFont('helvetica', 'normal');
    y += 6;
  }

  // items table
  doc.autoTable({
    startY: y,
    head: [['Sr.No', 'Particular', 'Rate', 'Unit', 'Qty', 'Amount']],
    body: d.rows.map((r, i) => [i + 1, r.particular, money(r.rate), r.unit, r.qty, money(r.amount)]),
    headStyles: { fillColor: [0, 123, 255] },
    columnStyles: {
      0: { halign: 'center', cellWidth: 16 },
      2: { halign: 'right' },
      4: { halign: 'right' },
      5: { halign: 'right' }
    }
  });

  // total and words, placed under the table
  y = doc.lastAutoTable.finalY + 10;
  doc.setFont('helvetica', 'bold');
  doc.text('Total Amount: Rs. ' + money(d.total), w - 14, y, { align: 'right' });
  doc.setFont('helvetica', 'normal');
  doc.text(doc.splitTextToSize('In words: ' + d.words, w - 28), 14, y + 8);

  // signature block on bills
  if (d.mode === 'bill') {
    const sy = Math.min(y + 40, 270);
    doc.text('For ' + BUSINESS.name, w - 14, sy, { align: 'right' });
    doc.text('Authorised signature', w - 14, sy + 18, { align: 'right' });
  }

  return doc;
}

$('download').onclick = () => {
  const d = getData();
  const label = d.mode === 'bill' ? 'Bill' : 'Quotation';
  const part = d.billNo || d.to || d.date || 'draft';
  const fileName = (label + '-' + part).replace(/[^\w.-]+/g, '_') + '.pdf';
  buildPdf(d).save(fileName);
  saveHistory(d);   // new line
};

const STORE_KEY = 'asArtsHistory';

// read the saved list (an empty list if nothing is saved or the data is broken)
function readHistory() {
  try {
    return JSON.parse(localStorage.getItem(STORE_KEY)) || [];
  } catch {
    return [];
  }
}

// add a document to the top of the list, keep the latest 100
function saveHistory(d) {
  const list = readHistory();
  list.unshift({ id: Date.now(), data: d });
  localStorage.setItem(STORE_KEY, JSON.stringify(list.slice(0, 100)));
  renderHistory();
}

// put a saved document back into the form
function loadData(d) {
  setMode(d.mode);
  ['phone1', 'phone2', 'address', 'to', 'pan', 'billNo', 'date', 'subject']
    .forEach(key => { $(key).value = d[key] || ''; });
  $('rows').innerHTML = '';
  (d.rows.length ? d.rows : [{}]).forEach(r => addRow(r));
}

// draw the list in the side panel
function renderHistory() {
  const box = $('historyList');
  const list = readHistory();
  box.innerHTML = '';

  if (list.length === 0) {
    box.innerHTML = '<p class="empty">Nothing saved yet.</p>';
    return;
  }

  list.forEach(({ id, data }) => {
    const item = document.createElement('div');
    item.className = 'item';

    const top = document.createElement('div');
    top.className = 'top';
    const kind = document.createElement('span');
    kind.textContent = data.mode === 'bill' ? 'Bill' : 'Quotation';
    const amount = document.createElement('span');
    amount.textContent = 'Rs. ' + money(data.total);
    top.append(kind, amount);

    const sub = document.createElement('div');
    sub.className = 'sub';
    sub.textContent = [data.to, data.subject, fmtDate(data.date)].filter(Boolean).join(' | ');

    const del = document.createElement('button');
    del.className = 'del';
    del.textContent = 'Delete';
    del.onclick = e => {
      e.stopPropagation();   // stops the click from also opening the item
      const rest = readHistory().filter(x => x.id !== id);
      localStorage.setItem(STORE_KEY, JSON.stringify(rest));
      renderHistory();
    };

    item.append(top, sub, del);
    item.onclick = () => {
      loadData(data);
      $('panel').classList.remove('open');
      window.scrollTo(0, 0);
    };
    box.appendChild(item);
  });
}

// open and close the panel
$('fab').onclick = () => $('panel').classList.add('open');
$('closePanel').onclick = () => $('panel').classList.remove('open');

renderHistory();