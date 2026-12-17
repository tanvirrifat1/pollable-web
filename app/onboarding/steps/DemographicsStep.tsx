"use client";

import { useState } from "react";
import { Field, SelectInput } from "@/components/app/form";
import { ETHNICITIES, GENDERS } from "@/lib/profile-options";
import { StepActions, StepHeader, fieldClass } from "./ui";

export type Demographics = { birthDate: string; gender: string; ethnicity: string };


function Select({ id, label, options, value, onChange }: { id: string; label: string; options: string[]; value: string; onChange: (v: string) => void }) {
  return (
    <Field label={label} htmlFor={id}>
      <SelectInput id={id} options={options} value={value} onChange={(e) => onChange(e.target.value)} />
    </Field>
  );
}

export function DemographicsStep({ value, onChange, onNext }: { value: Demographics; onChange: (v: Demographics) => void; onNext: () => void }) {
  const [dateError, setDateError] = useState<string>();
  const submit = () => {
    if (value.birthDate && value.birthDate > new Date().toISOString().slice(0, 10)) return setDateError("Birth date can't be in the future");
    setDateError(undefined);
    onNext();
  };
  return (
    <div>
      <StepHeader title="Unlock Demographic Insights" subtitle="Share your demographics to see how different groups vote on polls." />
      <div className="space-y-4">
        <div>
          <label htmlFor="birthDate" className="mb-1.5 block text-sm font-medium text-gray-800">Birth Date</label>
          <input id="birthDate" type="date"
            // Set max when the picker is used (not during render) so the page can stay prerendered.
            onFocus={(e) => (e.currentTarget.max = new Date().toISOString().slice(0, 10))}
            value={value.birthDate} onChange={(e) => onChange({ ...value, birthDate: e.target.value })} className={fieldClass}
            aria-invalid={!!dateError} aria-describedby={dateError ? "birthDate-error" : undefined} />
          {dateError && <p id="birthDate-error" className="mt-1 text-xs text-red-500">{dateError}</p>}
        </div>
        <Select id="gender" label="Gender" options={GENDERS} value={value.gender} onChange={(gender) => onChange({ ...value, gender })} />
        <Select id="ethnicity" label="Ethnicity" options={ETHNICITIES} value={value.ethnicity} onChange={(ethnicity) => onChange({ ...value, ethnicity })} />
      </div>
      <div className="mt-6 rounded-lg bg-sky-50 px-4 py-3 text-xs leading-relaxed text-sky-700">
        <span className="font-semibold">Why share this?</span> When you provide demographics, you&apos;ll see how different age groups, genders, and ethnicities vote on polls.
      </div>
      <StepActions onPrimary={submit} onSkip={onNext} />
    </div>
  );
}
