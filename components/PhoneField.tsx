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
    <label className="block min-w-0 text-sm font-semibold">
      Phone No *
      <div className="mt-2 flex w-full min-w-0 rounded border border-black/15 focus-within:ring-2 focus-within:ring-[var(--gold)]">
        <select
          name="countryCode"
          aria-label="Country calling code"
          defaultValue="+60"
          className="w-[112px] max-w-[40%] shrink-0 rounded-l bg-[var(--ivory)] px-2 py-3 text-xs sm:w-36 sm:text-sm"
        >
          {countryCodes.map(({ country, code, dialCode }) => (
            <option key={code} value={dialCode}>{code} {dialCode} ({country})</option>
          ))}
        </select>
        <input
          required
          name="phone"
          type="tel"
          autoComplete="tel-national"
          className="w-0 min-w-0 flex-1 rounded-r px-3 py-3 text-sm outline-none"
        />
      </div>
    </label>
  );
}
