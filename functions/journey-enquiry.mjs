const destinationNames = {
  sandakphu: "Sandakphu",
  darjeeling: "Darjeeling",
  sikkim: "Sikkim",
  kashmir: "Kashmir",
  himachal: "Himachal Pradesh"
};

const catalogLabel = value => typeof value === "string" ? value.trim().slice(0, 160) : "";

export function validateJourneyEnquiry(body) {
  const selectors = ["trip", "destination"].filter(key => Object.hasOwn(body, key));
  const kind = selectors[0];
  const slug = body[kind];
  if (selectors.length !== 1 || typeof slug !== "string" || slug.length > 100 || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) {
    return { error: "Choose a valid journey or destination before submitting." };
  }

  const phone = typeof body.phone === "string" ? body.phone.trim() : "";
  const digits = phone.replace(/\D/g, "").length;
  if (phone.length > 40 || !/^\+?[0-9 ().-]+$/.test(phone) || digits < 7 || digits > 15) {
    return { error: "Enter a valid phone number with 7 to 15 digits." };
  }

  const date = body.date;
  if (typeof date !== "string" || !/^[0-9]{4}-(0[1-9]|1[0-2])$/.test(date) || date < new Date().toISOString().slice(0, 7)) {
    return { error: "Choose this month or a future travel month." };
  }

  if (!Number.isSafeInteger(body.guests) || body.guests < 1) {
    return { error: "Enter the number of travellers as a whole number of at least 1." };
  }

  const message = typeof body.message === "string" ? body.message.trim().replace(/[\u0000-\u0008\u000b-\u001f\u007f]/g, "").trim() : "";
  if (message.length < 5 || message.length > 2_000) {
    return { error: "Enter an enquiry of 5 to 2,000 characters." };
  }
  if (body.consent !== true) return { error: "Agree to the privacy policy and contact consent before submitting." };

  return { kind, slug, fields: { phone, date, guests: String(body.guests), message } };
}

export function resolveJourneyEnquiry(kind, slug, content, tripNames) {
  const destinations = Array.isArray(content?.destinations) && content.destinations.length ? content.destinations : null;
  function destinationTitle(key) {
    if (destinations) return catalogLabel(destinations.find(item => item?.slug === key)?.title);
    return Object.hasOwn(destinationNames, key) ? destinationNames[key] : "";
  }

  if (kind === "destination") {
    const place = destinationTitle(slug);
    return place ? { place, interest: "Destination enquiry" } : null;
  }

  const publishedTrips = Array.isArray(content?.trips) && content.trips.length ? content.trips : null;
  if (publishedTrips) {
    const trip = publishedTrips.find(item => item?.slug === slug);
    const tripName = catalogLabel(trip?.title);
    if (!tripName) return null;
    const place = (Array.isArray(trip.destinations) ? destinationTitle(trip.destinations[0]) : "") || catalogLabel(trip.region);
    return { trip: slug, tripName, place, style: catalogLabel(trip.category), interest: "Journey enquiry" };
  }

  if (!Object.hasOwn(tripNames, slug)) return null;
  const place = destinationTitle(slug === "weekend" ? "darjeeling" : slug.split("-")[0]);
  return { trip: slug, tripName: tripNames[slug], place, interest: "Journey enquiry" };
}
