import intlTelInput from "./vendor/intl-tel-input/js/intlTelInputWithUtils.js";

const supportedCountries = new Set(intlTelInput.getAllCountries().map(country => country.iso2));
let stylesReady;

function suggestedCountry(visitorCountry) {
  const timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone;
  const indiaTimeZone = timeZone === "Asia/Kolkata" || timeZone === "Asia/Calcutta";
  const regions = navigator.languages.map(language => new Intl.Locale(language).region);
  return [visitorCountry, indiaTimeZone && "IN", ...regions, "IN"]
    .map(region => region ? region.toLowerCase() : "")
    .find(region => supportedCountries.has(region));
}

export async function createPhoneInput(input, getVisitorCountry) {
  stylesReady ||= new Promise((resolve, reject) => {
    const stylesheet = document.createElement("link");
    stylesheet.rel = "stylesheet";
    stylesheet.href = new URL("./vendor/intl-tel-input/css/intlTelInput.min.css", import.meta.url).href;
    stylesheet.addEventListener("load", resolve, { once: true });
    stylesheet.addEventListener("error", reject, { once: true });
    document.head.append(stylesheet);
  });
  await stylesReady;

  const wasFocused = document.activeElement === input;
  const initialCountry = () => suggestedCountry(getVisitorCountry());
  const picker = intlTelInput(input, {
    initialCountry: initialCountry(),
    countrySelectorMode: "DROPDOWN",
    separateDialCode: true,
    placeholderNumberPolicy: "AGGRESSIVE"
  });
  if (wasFocused) input.focus();

  return {
    getNumber: () => picker.getNumber(),
    setDisabled: disabled => picker.setDisabled(disabled),
    reset(phone) {
      picker.setNumber(phone || "");
      if (!phone) picker.setSelectedCountry(initialCountry());
      input.value = "";
    }
  };
}
