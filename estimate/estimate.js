(function () {
  var form = document.getElementById("estimate-form");
  var status = document.getElementById("estimate-status");
  var photoInput = document.getElementById("estimate-photo");
  var preview = document.getElementById("estimate-preview");
  if (!form) return;

  photoInput.addEventListener("change", function () {
    var file = photoInput.files && photoInput.files[0];
    if (!file) {
      preview.hidden = true;
      preview.removeAttribute("src");
      return;
    }
    preview.src = URL.createObjectURL(file);
    preview.hidden = false;
    preview.alt = "Selected job photo";
  });

  form.addEventListener("submit", function (event) {
    event.preventDefault();
    var file = photoInput.files && photoInput.files[0];
    if (!form.customer_name.value.trim() || !form.contact.value.trim() || !form.trade.value || form.details.value.trim().length < 12) {
      status.textContent = "Add your name, a way to reach you, the trade, and the job.";
      return;
    }
    if (!file) {
      status.textContent = "Add a photo of the job.";
      return;
    }
    status.textContent = "This static demo does not upload the photo or save the request. Call Bella at 541-833-0643 if you want to talk it through.";
  });
})();
