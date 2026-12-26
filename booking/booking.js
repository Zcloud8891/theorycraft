(function () {
  var nameEl = document.getElementById("booking-name");
  var pitchEl = document.getElementById("booking-pitch");
  var brand = document.getElementById("booking-brand");
  var list = document.getElementById("service-list");
  var serviceSelect = document.getElementById("service-id");
  var dateInput = document.getElementById("booking-date");
  var slotSelect = document.getElementById("slot-start");
  var form = document.getElementById("booking-form");
  var status = document.getElementById("booking-status");

  var config = {
    business_name: "Northline Appliance Repair",
    pitch: "Same-week repair visits for washers, dryers, and refrigerators. Pick a time and hold it with a deposit.",
    deposit_cents: 4000,
    hours: {
      slot_minutes: 60,
      days: {
        mon: [["09:00", "17:00"]],
        tue: [["09:00", "17:00"]],
        wed: [["09:00", "17:00"]],
        thu: [["09:00", "17:00"]],
        fri: [["09:00", "16:00"]],
        sat: [["10:00", "14:00"]],
        sun: [],
      },
    },
    services: [
      { id: "diagnostic", name: "Diagnostic visit", price_cents: 8900 },
      { id: "washer", name: "Washer repair", price_cents: 16500 },
      { id: "fridge", name: "Refrigerator repair", price_cents: 18500 },
    ],
  };
  var dayKeys = ["sun", "mon", "tue", "wed", "thu", "fri", "sat"];

  function money(cents) {
    return "$" + (cents / 100).toFixed(0);
  }

  function minutes(label) {
    var parts = label.split(":");
    return Number(parts[0]) * 60 + Number(parts[1]);
  }

  function labelFor(total) {
    var hour = Math.floor(total / 60);
    var minute = total % 60;
    var suffix = hour >= 12 ? "in the afternoon" : "in the morning";
    var shown = hour % 12 || 12;
    return shown + ":" + String(minute).padStart(2, "0") + " " + suffix;
  }

  function slotsFor(value) {
    if (!value) return [];
    var date = new Date(value + "T12:00:00");
    var windows = config.hours.days[dayKeys[date.getDay()]] || [];
    var slots = [];
    windows.forEach(function (window) {
      var start = minutes(window[0]);
      var end = minutes(window[1]);
      for (var cursor = start; cursor + config.hours.slot_minutes <= end; cursor += config.hours.slot_minutes) {
        slots.push({ start: value + "T" + String(Math.floor(cursor / 60)).padStart(2, "0") + ":" + String(cursor % 60).padStart(2, "0"), label: labelFor(cursor) });
      }
    });
    return slots;
  }

  function loadSlots() {
    slotSelect.innerHTML = "";
    var slots = slotsFor(dateInput.value);
    if (!slots.length) {
      var empty = document.createElement("option");
      empty.value = "";
      empty.textContent = "No times that day";
      slotSelect.append(empty);
      return;
    }
    slots.forEach(function (slot) {
      var option = document.createElement("option");
      option.value = slot.start;
      option.textContent = slot.label;
      slotSelect.append(option);
    });
  }

  function isoDate(date) {
    var month = String(date.getMonth() + 1).padStart(2, "0");
    var day = String(date.getDate()).padStart(2, "0");
    return date.getFullYear() + "-" + month + "-" + day;
  }

  document.title = config.business_name;
  nameEl.textContent = config.business_name;
  brand.textContent = config.business_name;
  pitchEl.textContent = config.pitch;
  config.services.forEach(function (service) {
    var card = document.createElement("article");
    card.className = "service-card";
    var heading = document.createElement("h2");
    heading.textContent = service.name;
    var price = document.createElement("p");
    price.textContent = money(service.price_cents);
    card.append(heading, price);
    list.append(card);
    var option = document.createElement("option");
    option.value = service.id;
    option.textContent = service.name + " · " + money(service.price_cents);
    serviceSelect.append(option);
  });

  var cursor = new Date();
  cursor.setDate(cursor.getDate() + 1);
  for (var i = 0; i < 8; i += 1) {
    var value = isoDate(cursor);
    if (slotsFor(value).length) {
      dateInput.value = value;
      break;
    }
    cursor.setDate(cursor.getDate() + 1);
  }
  loadSlots();
  dateInput.addEventListener("change", loadSlots);

  form.addEventListener("submit", function (event) {
    event.preventDefault();
    if (!form.customer_name.value.trim() || !form.contact.value.trim() || !serviceSelect.value || !slotSelect.value) {
      status.textContent = "Add a name, a way to reach you, a service, and a time.";
      return;
    }
    status.textContent = "This static demo does not save the booking. Nothing was charged. Call Bella at 541-833-0643 if you want to talk it through.";
  });
})();
