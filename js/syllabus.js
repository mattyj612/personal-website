/*
 * Syllabi on University Teaching. On laptops each week is a table row with an
 * arrow on the left: click the arrow (or the week's number or topic) to hide
 * its readings, leaving "3 readings" in their place; click again to show them.
 * Every week starts open. On phones the weeks are <details> that start closed.
 */
(function () {
  document.querySelectorAll('.syl-table').forEach(function (table) {
    table.classList.add('syl-ready'); // the arrows only show once this script runs
    table.addEventListener('click', function (e) {
      if (e.target.closest('a')) return;
      if (!e.target.closest('.syl-tog, td.n, td.t, .rc')) return;
      var tr = e.target.closest('tbody tr');
      if (!tr) return;
      var b = tr.querySelector('.syl-tog');
      var open = b.getAttribute('aria-expanded') === 'true';
      b.setAttribute('aria-expanded', open ? 'false' : 'true');
      b.setAttribute('aria-label', (open ? 'Show' : 'Hide') + ' the readings for week ' + tr.querySelector('td.n').textContent);
      tr.classList.toggle('closed', open);
    });
  });
})();
