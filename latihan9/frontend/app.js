$(document).ready(function () {
  const token = localStorage.getItem('token');
  
  if (token) {
    window.location.href = 'dashboard.html';
    return;
  }

  $('#loginForm').on('submit', function (e) {
    e.preventDefault();

    const emailVal = $('#email').val();
    const passVal = $('#password').val();

    $.ajax({
      url: 'http://localhost:3000/api/login',
      type: 'POST',
      contentType: 'application/json',
      data: JSON.stringify({
        email: emailVal,
        password: passVal
      }),
      success: function (response) {
        localStorage.setItem('token', response.token);

        $('#resultMessage').html(`
          <div class="alert-success" style="color: green; margin-top: 10px;">
            <strong>${response.message || 'Login berhasil!'} Mengalihkan ke Dashboard...</strong>
          </div>
        `);

        setTimeout(function () {
          window.location.href = 'dashboard.html';
        }, 1000);
      },
      error: function (xhr) {
        const res = xhr.responseJSON || {};
        let htmlError = `<div class="alert-error" style="color: red; margin-top: 10px;"><strong>${res.message || 'Terjadi kesalahan'}</strong>`;

        if (res.errors) {
          htmlError += '<ul style="margin-left: 18px; margin-top: 6px;">';
          res.errors.forEach(function (err) {
            htmlError += `<li>${err}</li>`;
          });
          htmlError += '</ul>';
        }

        htmlError += '</div>';
        $('#resultMessage').html(htmlError);
      }
    });
  });
});