
"use client";

const countryCodes = [
  { country: "Malaysia", code: "MY", dialCode: "+60" },
  { country: "India", code: "IN", dialCode: "+91" },
  { country: "Singapore", code: "SG", dialCode: "+65" },
  { country: "Indonesia", code: "ID", dialCode: "+62" },
  { country: "Thailand", code: "TH", dialCode: "+66" },
  { country: "Australia", code: "AU", dialCode: "+61" },
  { country: "United Kingdom", code: "GB", dialCode: "+44" },
  { country: "United States", code: "US", dialCode: "+1" },
];

export default function PhoneField() {
  return (
    <label className="home-contact-full block min-w-0 text-sm font-semibold">
      

      <div className="mt-2 flex w-full min-w-0 rounded border border-black/15 focus-within:ring-2 focus-within:ring-[var(--gold)]">
        <select
          name="countryCode"
          aria-label="Country calling code"
          defaultValue="+60"
          className="w-[152px] min-w-0 max-w-[58%] shrink-0 rounded-l bg-[var(--ivory)] px-2 py-3 text-xs min-[360px]:w-[172px] sm:w-[220px] sm:max-w-[60%] sm:px-3 sm:text-sm"
        >
          {countryCodes.map(({ country, code, dialCode }) => (
            <option key={code} value={dialCode}>
              {code} {dialCode} ({country})
            </option>
          ))}
        </select>

        <input
          required
          id="phone"
          name="phone"
          type="tel"
          inputMode="numeric"
          autoComplete="tel-national"
          minLength={7}
          maxLength={15}
          pattern="[0-9]{7,15}"
          title="Enter a valid phone number using 7 to 15 digits only."
          placeholder="Enter phone number"
          onInput={(event) => {
            event.currentTarget.value =
              event.currentTarget.value.replace(/\D/g, "").slice(0, 15);
          }}
          className="w-0 min-w-0 flex-1 rounded-r px-3 py-3 text-sm outline-none"
        />
      </div>
    </label>
  );
}
