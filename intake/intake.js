(function () {
  var form = document.getElementById("intake-form");
  var status = document.getElementById("intake-status");
  if (!form || !status) return;

  function value(name) {
    var field = form.elements[name];
    return field ? String(field.value || "").trim() : "";
  }

  form.addEventListener("submit", function (event) {
    event.preventDefault();
    var business = value("business_name");
    var idea = value("idea");
    var customers = value("target_customers");
    var revenue = value("revenue_model");
    var email = value("contact_email");
    var problems = [];
    if (!business) problems.push("Add the business name.");
    if (idea.length < 20) problems.push("Describe the idea in at least 20 characters.");
    if (!customers) problems.push("Say who the customers are.");
    if (!revenue) problems.push("Choose how the business gets paid.");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) problems.push("Add a valid email.");
    if (problems.length) {
      status.textContent = problems.join(" ");
      return;
    }

    var body = [
      "Business name: " + business,
      "Idea: " + idea,
      "Target customers: " + customers,
      "How the business gets paid: " + revenue,
      "Email: " + email,
    ].join("\n");
    var href =
      "mailto:jeremy@dojoreceptionist.com?subject=" +
      encodeURIComponent("TheoryCraft idea") +
      "&body=" +
      encodeURIComponent(body);

    status.textContent = "";
    var note = document.createTextNode("Your email app should open with the answers filled in. ");
    var link = document.createElement("a");
    link.href = href;
    link.textContent = "Open the email";
    status.append(note, link);
    window.location.href = href;
  });
})();
